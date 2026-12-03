import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { sendInterviewLinksEmail } from '@/lib/onboarding-emails'
import { ONBOARDING_CONFIG } from '@/lib/onboarding-config'
import { interviewLinksSms } from '@/lib/onboarding-videos/email'
import { isMissingTable } from '@/lib/leads/schema'
import { last4 } from '@/lib/sms/phone'
import { readSmsConfig } from '@/lib/sms/config'
import { quoSend } from '@/lib/sms/quo'
import { isValidPart } from './config'
import { bothBooked, pickConsentedMobile, sendDecision, textDecision, type EmailRow, type TextRow } from './logic'

// The admin client is untyped for these new tables until the types are regenerated after the migration.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = any

export type SendOutcome =
  | 'waiting'
  | 'sent'
  | 'already_sent'
  | 'skipped_booked'
  | 'skipped_no_mobile'
  | 'skipped_disabled'
  | 'in_progress'
  | 'dry_run'
  | 'not_ready'
  | 'failed'

export type SendReport = { email: SendOutcome; sms: SendOutcome }

export type WatchResult =
  | { ok: true; completed: number[]; email: SendOutcome; sms: SendOutcome }
  | { ok: false; error: string }

type DoctorRow = {
  id: string
  email: string | null
  first_name: string | null
  spotlight_status: string | null
  live_feature_status: string | null
  lead_alert_phones: unknown
  sms_alerts_enabled: boolean | null
  sms_alerts_consent_at: string | null
}

type SendRow = EmailRow & TextRow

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
  const report = await maybeSendInterviewLinks(doctorId, parts)
  return { ok: true, completed: parts, email: report.email, sms: report.sms }
}

/**
 * Sends the interview links email and text once, when every required part is done.
 * Each channel is claimed and stamped on its own, so a failed email does not
 * block the text and a failed text does not block the email.
 *
 * Set ONBOARDING_INTERVIEW_EMAIL_DRY_RUN=1 to log instead of send. Nothing is
 * claimed or recorded in a dry run, for either channel.
 */
export async function maybeSendInterviewLinks(doctorId: string, knownParts?: number[]): Promise<SendReport> {
  const waiting: SendReport = { email: 'waiting', sms: 'waiting' }
  const admin = createAdminClient() as Admin
  const parts = knownParts ?? (await loadCompletedParts(admin, doctorId)).parts
  const now = Date.now()

  const existing = await admin
    .from('onboarding_interview_email')
    .select('sent_at, claimed_at, skipped_reason, sms_sent_at, sms_claimed_at, sms_skipped_reason')
    .eq('doctor_id', doctorId)
    .maybeSingle()
  if (existing.error) {
    if (isMissingTable(existing.error)) return { email: 'not_ready', sms: 'not_ready' }
    throw new Error(`interview email record unavailable: ${existing.error.message || existing.error}`)
  }
  const row: SendRow | null = existing.data || null
  const emailPlan = sendDecision({ completed: parts, row, now })
  const smsPlan = textDecision({ completed: parts, row, now })
  if (emailPlan.action === 'wait' && smsPlan.action === 'wait') return waiting

  const doctor = await admin
    .from('doctors')
    .select('id, email, first_name, spotlight_status, live_feature_status, lead_alert_phones, sms_alerts_enabled, sms_alerts_consent_at')
    .eq('id', doctorId)
    .maybeSingle()
  if (doctor.error || !doctor.data) {
    return {
      email: emailPlan.action === 'done' ? outcomeFromRow(row, 'email') : 'failed',
      sms: smsPlan.action === 'done' ? outcomeFromRow(row, 'sms') : 'failed',
    }
  }

  if (process.env.ONBOARDING_INTERVIEW_EMAIL_DRY_RUN === '1') {
    console.log('[onboarding-videos] dry run: would send interview email and text to doctor', doctorId)
    return { email: 'dry_run', sms: 'dry_run' }
  }

  const current = await ensureSendRow(admin, doctorId, row)
  if (current === 'not_ready') return { email: 'not_ready', sms: 'not_ready' }

  if (bothBooked(doctor.data.spotlight_status, doctor.data.live_feature_status)) {
    return {
      email: await skipChannel(admin, doctorId, 'email', 'already_booked', sendDecision({ completed: parts, row: current, now })),
      sms: await skipChannel(admin, doctorId, 'sms', 'already_booked', textDecision({ completed: parts, row: current, now })),
    }
  }

  // Run both attempts even if the first one fails.
  const email = await sendEmailChannel(admin, doctorId, doctor.data, parts, now, current)
  const sms = await sendSmsChannel(admin, doctorId, doctor.data, parts, now, current)
  return { email, sms }
}

function outcomeFromRow(row: SendRow | null, channel: 'email' | 'sms'): SendOutcome {
  if (!row) return 'already_sent'
  if (channel === 'email') {
    if (row.skipped_reason === 'already_booked') return 'skipped_booked'
    if (row.skipped_reason) return 'already_sent'
    return 'already_sent'
  }
  if (row.sms_skipped_reason === 'already_booked') return 'skipped_booked'
  if (row.sms_skipped_reason === 'no_consented_mobile') return 'skipped_no_mobile'
  if (row.sms_skipped_reason === 'disabled') return 'skipped_disabled'
  return 'already_sent'
}

async function ensureSendRow(admin: Admin, doctorId: string, row: SendRow | null): Promise<SendRow | 'not_ready'> {
  if (row) return row
  const empty: SendRow = { sent_at: null, claimed_at: null, skipped_reason: null, sms_sent_at: null, sms_claimed_at: null, sms_skipped_reason: null }
  const inserted = await admin.from('onboarding_interview_email').insert({ doctor_id: doctorId })
  if (!inserted.error || inserted.error.code === '23505') return empty
  if (isMissingTable(inserted.error)) return 'not_ready'
  throw new Error(`interview email row failed: ${inserted.error.message || inserted.error}`)
}

async function claimChannel(
  admin: Admin,
  doctorId: string,
  channel: 'email' | 'sms',
  plan: { action: string; claimedAt?: string | null },
  claimedAt: string,
): Promise<boolean> {
  const claimedCol = channel === 'email' ? 'claimed_at' : 'sms_claimed_at'
  const sentCol = channel === 'email' ? 'sent_at' : 'sms_sent_at'
  const skippedCol = channel === 'email' ? 'skipped_reason' : 'sms_skipped_reason'
  if (plan.action !== 'claim' && plan.action !== 'reclaim') return false
  let update = admin
    .from('onboarding_interview_email')
    .update({ [claimedCol]: claimedAt })
    .eq('doctor_id', doctorId)
    .is(sentCol, null)
    .is(skippedCol, null)
  update = plan.action === 'reclaim' && plan.claimedAt
    ? update.eq(claimedCol, plan.claimedAt)
    : update.is(claimedCol, null)
  const taken = await update.select('doctor_id')
  return !taken.error && Array.isArray(taken.data) && taken.data.length === 1
}

async function skipChannel(
  admin: Admin,
  doctorId: string,
  channel: 'email' | 'sms',
  reason: string,
  plan: { action: string },
): Promise<SendOutcome> {
  if (plan.action === 'done') {
    return reason === 'already_booked' ? 'skipped_booked' : reason === 'no_consented_mobile' ? 'skipped_no_mobile' : reason === 'disabled' ? 'skipped_disabled' : 'already_sent'
  }
  if (plan.action === 'wait' || plan.action === 'in_progress') {
    if (plan.action === 'in_progress') return 'in_progress'
    return 'waiting'
  }
  const patch = channel === 'email'
    ? { claimed_at: null, skipped_reason: reason }
    : { sms_claimed_at: null, sms_skipped_reason: reason }
  await admin.from('onboarding_interview_email').update(patch).eq('doctor_id', doctorId)
  if (reason === 'already_booked') return 'skipped_booked'
  if (reason === 'no_consented_mobile') return 'skipped_no_mobile'
  if (reason === 'disabled') return 'skipped_disabled'
  return 'already_sent'
}

async function sendEmailChannel(
  admin: Admin,
  doctorId: string,
  doctor: DoctorRow,
  parts: number[],
  now: number,
  row: SendRow | null,
): Promise<SendOutcome> {
  const plan = sendDecision({ completed: parts, row, now })
  if (plan.action === 'wait') return 'waiting'
  if (plan.action === 'done') return outcomeFromRow(row, 'email')
  if (plan.action === 'in_progress') return 'in_progress'
  if (!doctor.email) return 'failed'

  const claimedAt = new Date(now).toISOString()
  const owned = await claimChannel(admin, doctorId, 'email', plan, claimedAt)
  if (!owned) return 'in_progress'

  const result = await sendInterviewLinksEmail({ first_name: doctor.first_name || '', email: doctor.email })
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

async function sendSmsChannel(
  admin: Admin,
  doctorId: string,
  doctor: DoctorRow,
  parts: number[],
  now: number,
  row: SendRow | null,
): Promise<SendOutcome> {
  const plan = textDecision({ completed: parts, row, now })
  if (plan.action === 'wait') return 'waiting'
  if (plan.action === 'done') return outcomeFromRow(row, 'sms')
  if (plan.action === 'in_progress') return 'in_progress'

  const mobile = pickConsentedMobile({
    leadAlertPhones: doctor.lead_alert_phones,
    smsAlertsEnabled: doctor.sms_alerts_enabled,
    smsAlertsConsentAt: doctor.sms_alerts_consent_at,
  })
  if (!mobile) return skipChannel(admin, doctorId, 'sms', 'no_consented_mobile', plan)

  const runtime = readSmsConfig()
  if (!runtime.enabled) return skipChannel(admin, doctorId, 'sms', 'disabled', plan)

  const claimedAt = new Date(now).toISOString()
  const owned = await claimChannel(admin, doctorId, 'sms', plan, claimedAt)
  if (!owned) return 'in_progress'

  let to = mobile
  let content = interviewLinksSms({
    firstName: doctor.first_name,
    spotlightUrl: ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT,
    igLiveUrl: ONBOARDING_CONFIG.CALENDLY_IG_LIVE,
  })
  if (runtime.testRedirect) {
    if (!runtime.testPhone) {
      await admin
        .from('onboarding_interview_email')
        .update({ sms_claimed_at: null, sms_last_error: 'test_phone_invalid' })
        .eq('doctor_id', doctorId)
      return 'failed'
    }
    to = runtime.testPhone
    content = `[TEST for ...${last4(mobile)}] ${content}`
  }

  const result = await quoSend({ to, content })
  if (result.ok) {
    await admin
      .from('onboarding_interview_email')
      .update({ sms_sent_at: new Date().toISOString(), sms_claimed_at: null, sms_last_error: null })
      .eq('doctor_id', doctorId)
    return 'sent'
  }
  await admin
    .from('onboarding_interview_email')
    .update({ sms_claimed_at: null, sms_last_error: String(result.code || 'send failed').slice(0, 300) })
    .eq('doctor_id', doctorId)
  return 'failed'
}
