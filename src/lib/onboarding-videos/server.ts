import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { sendInterviewLinksEmail } from '@/lib/onboarding-emails'
import { isMissingTable } from '@/lib/leads/schema'
import { isValidPart } from './config'
import { bothBooked, sendDecision, type EmailRow } from './logic'

// The admin client is untyped for these new tables until the types are regenerated after the migration.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = any

export type WatchResult =
  | { ok: true; completed: number[]; email: SendOutcome }
  | { ok: false; error: string }

export type SendOutcome =
  | 'waiting'
  | 'sent'
  | 'already_sent'
  | 'skipped_booked'
  | 'in_progress'
  | 'dry_run'
  | 'not_ready'
  | 'failed'

export async function loadCompletedParts(admin: Admin, doctorId: string): Promise<{ parts: number[]; ready: boolean }> {
  const { data, error } = await admin.from('onboarding_video_progress').select('part').eq('doctor_id', doctorId)
  if (error) {
    if (isMissingTable(error)) return { parts: [], ready: false }
    throw new Error(`onboarding video progress unavailable: ${error.message || error}`)
  }
  const parts = (Array.isArray(data) ? data : []).map((row: { part: number }) => Number(row.part)).filter((part: number) => Number.isInteger(part))
  return { parts, ready: true }
}

/** Records one finished part. Safe to call again for the same part. */
export async function recordPartWatched(doctorId: string, part: number): Promise<WatchResult> {
  if (!isValidPart(part)) return { ok: false, error: 'Unknown video.' }
  const admin = createAdminClient() as Admin
  const saved = await admin
    .from('onboarding_video_progress')
    .upsert({ doctor_id: doctorId, part }, { onConflict: 'doctor_id,part', ignoreDuplicates: true })
  if (saved.error) {
    if (isMissingTable(saved.error)) return { ok: false, error: 'Progress is not available yet.' }
    console.error('[onboarding-videos] save failed', saved.error.message || saved.error)
    return { ok: false, error: 'Could not save your progress. Try again.' }
  }
  const { parts } = await loadCompletedParts(admin, doctorId)
  const email = await maybeSendInterviewLinks(doctorId, parts)
  return { ok: true, completed: parts, email }
}

/**
 * Sends the interview links email once, when every required part is done.
 * The send record is claimed first (one row per doctor), so two requests at the
 * same moment cannot both send. A failed send releases the claim so the next
 * visit to the videos page, or the next finished part, retries it.
 *
 * Set ONBOARDING_INTERVIEW_EMAIL_DRY_RUN=1 to log instead of send. Nothing is
 * claimed or recorded in a dry run.
 */
export async function maybeSendInterviewLinks(doctorId: string, knownParts?: number[]): Promise<SendOutcome> {
  const admin = createAdminClient() as Admin
  const parts = knownParts ?? (await loadCompletedParts(admin, doctorId)).parts
  const now = Date.now()

  const existing = await admin
    .from('onboarding_interview_email')
    .select('sent_at, claimed_at, skipped_reason')
    .eq('doctor_id', doctorId)
    .maybeSingle()
  if (existing.error) {
    if (isMissingTable(existing.error)) return 'not_ready'
    throw new Error(`interview email record unavailable: ${existing.error.message || existing.error}`)
  }
  const row: EmailRow | null = existing.data || null
  const decision = sendDecision({ completed: parts, row, now })
  if (decision.action === 'wait') return 'waiting'
  if (decision.action === 'done') return 'already_sent'
  if (decision.action === 'in_progress') return 'in_progress'

  const doctor = await admin
    .from('doctors')
    .select('id, email, first_name, spotlight_status, live_feature_status')
    .eq('id', doctorId)
    .maybeSingle()
  if (doctor.error || !doctor.data?.email) return 'failed'

  if (process.env.ONBOARDING_INTERVIEW_EMAIL_DRY_RUN === '1') {
    console.log('[onboarding-videos] dry run: would send interview links to doctor', doctorId)
    return 'dry_run'
  }

  const claimedAt = new Date(now).toISOString()
  let owned = false
  if (decision.action === 'claim') {
    const inserted = await admin.from('onboarding_interview_email').insert({ doctor_id: doctorId, claimed_at: claimedAt })
    if (!inserted.error) owned = true
    else if (inserted.error.code !== '23505') {
      if (isMissingTable(inserted.error)) return 'not_ready'
      throw new Error(`interview email claim failed: ${inserted.error.message || inserted.error}`)
    }
  } else {
    // Take over a released or stale claim. The filter makes sure only one request wins.
    let update = admin
      .from('onboarding_interview_email')
      .update({ claimed_at: claimedAt })
      .eq('doctor_id', doctorId)
      .is('sent_at', null)
      .is('skipped_reason', null)
    update = decision.claimedAt ? update.eq('claimed_at', decision.claimedAt) : update.is('claimed_at', null)
    const taken = await update.select('doctor_id')
    owned = !taken.error && Array.isArray(taken.data) && taken.data.length === 1
  }
  if (!owned) return 'in_progress'

  if (bothBooked(doctor.data.spotlight_status, doctor.data.live_feature_status)) {
    await admin
      .from('onboarding_interview_email')
      .update({ claimed_at: null, skipped_reason: 'already_booked' })
      .eq('doctor_id', doctorId)
    return 'skipped_booked'
  }

  const result = await sendInterviewLinksEmail({ first_name: doctor.data.first_name || '', email: doctor.data.email })
  if (result.success) {
    await admin
      .from('onboarding_interview_email')
      .update({ sent_at: new Date().toISOString(), claimed_at: null, last_error: null })
      .eq('doctor_id', doctorId)
    return 'sent'
  }
  await admin
    .from('onboarding_interview_email')
    .update({ claimed_at: null, last_error: String(result.error || 'send failed').slice(0, 300) })
    .eq('doctor_id', doctorId)
  return 'failed'
}
