import 'server-only'
import { createAdminClient } from '@/lib/supabase-admin'
import { readSmsConfig } from './config.ts'
import { sendFollowupTexts as deliverFollowup, sendLeadTexts as deliver } from './engine.ts'
import { supabaseSmsStore } from './store.ts'
import type { DoctorAlertTarget, PatientAlertTarget } from './types.ts'

export async function sendLeadTexts(input: {
  requestId: string
  doctor: DoctorAlertTarget
  patient: PatientAlertTarget
  smsConsentSaved: boolean
  officeBody?: string | null
  acknowledgeToken?: string | null
}): Promise<void> {
  try {
    const db = createAdminClient()
    await deliver({
      requestId: input.requestId,
      doctor: input.doctor,
      patient: input.patient,
      smsConsentSaved: input.smsConsentSaved,
      officeBody: input.officeBody,
      acknowledgeToken: input.acknowledgeToken,
      store: supabaseSmsStore(db as unknown as Parameters<typeof supabaseSmsStore>[0]),
      runtime: readSmsConfig(),
    })
  } catch {
    console.warn('[SMS] lead texts stopped')
  }
}

export async function sendFollowupTexts(input: {
  requestId: string
  doctor: DoctorAlertTarget
  patient: PatientAlertTarget
  kind: 'doctor_lead_reminder' | 'doctor_voicemail_nudge' | 'doctor_patient_not_yet' | 'patient_checkin'
  dedupeSuffix: string
  acknowledgeToken?: string | null
  checkinToken?: string | null
  hoursWaiting?: number
  smsConsentSaved?: boolean
}): Promise<void> {
  try {
    const db = createAdminClient()
    await deliverFollowup({
      ...input,
      store: supabaseSmsStore(db as unknown as Parameters<typeof supabaseSmsStore>[0]),
      runtime: readSmsConfig(),
    })
  } catch {
    console.warn('[SMS] follow-up texts stopped')
  }
}
