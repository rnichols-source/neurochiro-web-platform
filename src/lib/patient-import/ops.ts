import 'server-only'
import { getDoctorTimezone } from '@/lib/doctor-timezone'
import { phiEmailProvider } from '@/lib/email/provider'
import { suppressionKey } from './hashing.ts'
import { nextInviteStep, shouldPurgeUnclaimed, textAllowed, insideTextWindow, DELETE_WITHIN_DAYS, type InviteStep } from './policy.ts'
import { inviteEmail, inviteText } from './messages.ts'
import { neurochiroPostalAddress, patientImportEnabled, siteUrl } from './config.ts'
import { inviteToken, logEvent, patientDb } from './server.ts'

const WIPE = { first_name: null, last_name: null, email: null, mobile_phone: null, zip_code: null, sms_consent: false, sms_consent_date: null }

export type CloseReason = 'opted_out' | 'declined' | 'removed'

/** Stops all contact, wipes contact fields, and (for patient choices) suppresses future invites. */
export async function closeRecord(recordId: string, reason: CloseReason, actorId: string | null = null): Promise<boolean> {
  const admin = patientDb()
  const found = await admin.from('patient_import_records').select('id, doctor_id, email, mobile_phone, status').eq('id', recordId).maybeSingle()
  if (!found.data?.id) return false
  if (found.data.status === 'activated' && reason !== 'removed') return false
  if (reason !== 'removed') {
    const keys = [] as { key_sha256: string; kind: string; reason: string }[]
    if (found.data.email) keys.push({ key_sha256: suppressionKey('email', found.data.email), kind: 'email', reason })
    if (found.data.mobile_phone) keys.push({ key_sha256: suppressionKey('phone', found.data.mobile_phone), kind: 'phone', reason })
    if (keys.length) await admin.from('patient_import_suppressions').upsert(keys, { onConflict: 'key_sha256', ignoreDuplicates: true })
  }
  const now = new Date().toISOString()
  const patch = found.data.status === 'activated'
    ? { mobile_phone: null, zip_code: null, sms_consent: false, sms_consent_date: null, updated_at: now }
    : { ...WIPE, status: reason, closed_at: now, updated_at: now }
  await admin.from('patient_import_records').update(patch).eq('id', recordId)
  await logEvent({ doctorId: found.data.doctor_id, actorId, recordId, event: `record_${reason}` })
  return true
}

type DueRecord = {
  id: string
  doctor_id: string
  first_name: string | null
  email: string | null
  mobile_phone: string | null
  sms_consent: boolean
  sms_consent_date: string | null
  status: 'pending' | 'invited'
  invites_sent: number
  texts_sent: number
  first_invited_at: string | null
  created_at: string
}

/**
 * Daily job. Purges first, then sends what is due.
 * Sending runs only when PATIENT_IMPORT_ENABLED=true, and goes through the PHI email provider,
 * which stays in dry-run (no network) until PATIENT_IMPORT_INVITES_LIVE=true with a BAA provider.
 */
export async function runPatientImportJob(now = new Date()): Promise<Record<string, number | string | boolean>> {
  const admin = patientDb()
  const out: Record<string, number | string | boolean> = { purged: 0, tombstonesDeleted: 0, emailed: 0, texted: 0, dryRun: false, skipped: 0 }

  // 1. Purge unclaimed records 90 days after the first invite.
  const open = await admin.from('patient_import_records')
    .select('id, status, invites_sent, first_invited_at, created_at')
    .in('status', ['pending', 'invited'])
    .limit(2000)
  if (open.error) return { ...out, error: 'tables not ready' }
  for (const rec of open.data || []) {
    if (shouldPurgeUnclaimed(rec, now)) {
      await admin.from('patient_import_records').delete().eq('id', rec.id)
      out.purged = Number(out.purged) + 1
    }
  }
  // 2. Closed rows already hold no contact data. Delete the remaining status rows after 30 days.
  const cutoff = new Date(now.getTime() - DELETE_WITHIN_DAYS * 86400000).toISOString()
  const old = await admin.from('patient_import_records').delete()
    .in('status', ['opted_out', 'declined', 'removed']).lt('closed_at', cutoff).select('id')
  out.tombstonesDeleted = old.data?.length || 0

  if (!patientImportEnabled()) return { ...out, sending: 'off' }
  const postal = neurochiroPostalAddress()
  if (!postal) return { ...out, sending: 'no postal address' }

  // 3. Only offices with a current, unrevoked agreement.
  const agreements = await admin.from('practice_data_agreements').select('doctor_id').is('revoked_at', null)
  const allowed = new Set<string>((agreements.data || []).map((a: { doctor_id: string }) => a.doctor_id))
  const due = await admin.from('patient_import_records')
    .select('id, doctor_id, first_name, email, mobile_phone, sms_consent, sms_consent_date, status, invites_sent, texts_sent, first_invited_at, created_at')
    .in('status', ['pending', 'invited'])
    .order('created_at', { ascending: true })
    .limit(300)
  const doctors = new Map<string, { clinic: string; tz: string }>()
  const provider = phiEmailProvider()
  out.dryRun = provider.id === 'dry-run'
  const textsLive = process.env.PATIENT_IMPORT_TEXTS_LIVE === 'true'
  for (const rec of (due.data || []) as DueRecord[]) {
    if (!allowed.has(rec.doctor_id) || !rec.email) { out.skipped = Number(out.skipped) + 1; continue }
    const step = nextInviteStep(rec, now)
    if (!step) continue
    const token = inviteToken(rec.id)
    if (!token) return { ...out, sending: 'no token secret' }
    if (!doctors.has(rec.doctor_id)) {
      const d = await admin.from('doctors').select('clinic_name, first_name, last_name, state, country').eq('id', rec.doctor_id).maybeSingle()
      const clinic = d.data?.clinic_name || [d.data?.first_name, d.data?.last_name].filter(Boolean).join(' ') || 'Your chiropractic office'
      doctors.set(rec.doctor_id, { clinic, tz: getDoctorTimezone(d.data?.state, d.data?.country, 'America/New_York') || 'America/New_York' })
    }
    const office = doctors.get(rec.doctor_id)!
    const base = `${siteUrl()}/practice-invite/${encodeURIComponent(token)}`
    const mail = inviteEmail({
      step,
      firstName: rec.first_name || '',
      clinicName: office.clinic,
      acceptUrl: base,
      declineUrl: `${base}?choice=decline`,
      unsubscribeUrl: `${base}?choice=stop`,
      postalAddress: postal,
    })
    const sent = await provider.send({
      from: process.env.PATIENT_EMAIL_FROM || 'NeuroChiro <invites@neurochiro.co>',
      to: rec.email,
      replyTo: 'support@neurochiro.co',
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      headers: {
        'List-Unsubscribe': `<${siteUrl()}/api/patient-import/unsubscribe?t=${encodeURIComponent(token)}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    })
    if (!sent.ok || sent.dryRun) {
      if (sent.ok) out.emailed = Number(out.emailed) + 1
      continue // dry-run: do not mark as sent, so going live later starts from the first invite.
    }
    const nowIso = now.toISOString()
    await admin.from('patient_import_records').update({
      status: 'invited',
      invites_sent: rec.invites_sent + 1,
      first_invited_at: rec.first_invited_at || nowIso,
      last_invited_at: nowIso,
      updated_at: nowIso,
    }).eq('id', rec.id)
    out.emailed = Number(out.emailed) + 1
    await logEvent({ doctorId: rec.doctor_id, recordId: rec.id, event: `email_${step}` })
    // One text with the first invite only, when consent is on file and it is daytime for the office.
    if (step === 'invite' && textsLive && textAllowed(rec) && rec.texts_sent === 0 && insideTextWindow(now, office.tz)) {
      const { quoSend } = await import('@/lib/sms/quo')
      const text = await quoSend({ to: rec.mobile_phone!, content: inviteText({ clinicName: office.clinic, acceptUrl: base }) })
      if ((text as { ok?: boolean }).ok) {
        await admin.from('patient_import_records').update({ texts_sent: 1 }).eq('id', rec.id)
        out.texted = Number(out.texted) + 1
        await logEvent({ doctorId: rec.doctor_id, recordId: rec.id, event: 'text_invite' })
      }
    }
  }
  return out
}

export function stepLabel(step: InviteStep): string {
  return step === 'invite' ? 'Invitation' : step === 'reminder_1' ? 'First reminder' : 'Last reminder'
}
