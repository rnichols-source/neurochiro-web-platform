'use server'

import { PATIENT_CONSENTS, PATIENT_CONSENT_VERSION, validatePatientConsent } from '@/lib/patient-import/messages'
import { patientImportEnabled } from '@/lib/patient-import/config'
import { closeRecord } from '@/lib/patient-import/ops'
import { clearInviteCookie, loadInviteFromCookie } from '@/lib/patient-import/claim'
import { logEvent, patientDb, requestMeta } from '@/lib/patient-import/server'

type Result = { ok: true; next?: string; message?: string } | { ok: false; error: string }

const REGISTER_NEXT = '/practice-invite'

/** Step 1: the patient ticks the consent boxes. Step 2: they sign in or create an account. Step 3: we link it. */
export async function acceptPracticeInvite(consents: Record<string, boolean>): Promise<Result> {
  if (!patientImportEnabled()) return { ok: false, error: 'This invitation is not active yet.' }
  const invite = await loadInviteFromCookie()
  if (!invite || (invite.status !== 'pending' && invite.status !== 'invited' && invite.status !== 'activated')) {
    return { ok: false, error: 'This invitation is no longer active.' }
  }
  if (invite.status === 'activated') return { ok: true, next: '/portal' }
  if (!validatePatientConsent(consents)) return { ok: false, error: 'Tick all three boxes to continue.' }
  const admin = patientDb()
  const meta = await requestMeta()
  const consent = {
    version: PATIENT_CONSENT_VERSION,
    statements: PATIENT_CONSENTS.map((c) => c.label),
    at: new Date().toISOString(),
    ip: meta.ip,
    user_agent: meta.userAgent,
  }
  await admin.from('patient_import_records').update({ patient_consent: consent, updated_at: consent.at }).eq('id', invite.recordId)
  await logEvent({ doctorId: invite.doctorId, recordId: invite.recordId, event: 'patient_consented', detail: { version: PATIENT_CONSENT_VERSION } })

  if (!invite.viewerEmail) {
    const params = new URLSearchParams({ role: 'patient', next: REGISTER_NEXT })
    return { ok: true, next: `/register?${params.toString()}` }
  }
  return claimForViewer()
}

/** Links the signed-in patient account. The account email must match the invited email. */
export async function claimForViewer(): Promise<Result> {
  if (!patientImportEnabled()) return { ok: false, error: 'This invitation is not active yet.' }
  const invite = await loadInviteFromCookie()
  if (!invite) return { ok: false, error: 'This invitation is no longer active.' }
  if (invite.status === 'activated') return { ok: true, next: '/portal' }
  if (!invite.consentRecorded) return { ok: false, error: 'Tick the boxes above first.' }
  if (!invite.viewerEmail) return { ok: true, next: `/register?${new URLSearchParams({ role: 'patient', next: REGISTER_NEXT })}` }
  if (!invite.viewerIsPatient) return { ok: false, error: 'You are signed in with a doctor or staff login. Sign out, then open the invitation again.' }
  if (invite.viewerEmail.toLowerCase() !== invite.email.toLowerCase()) {
    return { ok: false, error: 'Sign in with the email address this invitation was sent to.' }
  }
  const admin = patientDb()
  const { data: { user } } = await (await import('@/lib/supabase-server')).createServerSupabase().auth.getUser()
  if (!user) return { ok: false, error: 'Sign in first.' }
  await admin.from('community_home_doctors').upsert({ profile_id: user.id, doctor_id: invite.doctorId, updated_at: new Date().toISOString() }, { onConflict: 'profile_id' })
  const now = new Date().toISOString()
  // Account now exists and belongs to the patient. Keep only what the office list needs.
  await admin.from('patient_import_records').update({
    status: 'activated', claimed_profile_id: user.id, claimed_at: now,
    mobile_phone: null, zip_code: null, sms_consent: false, sms_consent_date: null, updated_at: now,
  }).eq('id', invite.recordId)
  await logEvent({ doctorId: invite.doctorId, actorId: user.id, recordId: invite.recordId, event: 'patient_activated' })
  await clearInviteCookie()
  return { ok: true, next: '/portal' }
}

export async function declinePracticeInvite(): Promise<Result> {
  const invite = await loadInviteFromCookie()
  if (!invite) return { ok: true, message: 'Done. Your information has been deleted.' }
  if (invite.status === 'activated') return { ok: false, error: 'You already joined. You can delete your account from your settings.' }
  await closeRecord(invite.recordId, 'declined')
  await clearInviteCookie()
  return { ok: true, message: 'Done. We deleted your information and will not contact you again.' }
}

export async function stopPracticeInviteEmails(): Promise<Result> {
  const invite = await loadInviteFromCookie()
  if (!invite) return { ok: true, message: 'Done. You will not get more invitation emails.' }
  if (invite.status === 'activated') return { ok: true, message: 'You already joined. Manage emails in your account settings.' }
  await closeRecord(invite.recordId, 'opted_out')
  await clearInviteCookie()
  return { ok: true, message: 'Done. You will not get more invitation emails, and we deleted your information.' }
}
