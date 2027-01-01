'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase-admin'
import { getPortalContext } from '@/lib/portal/context'
import { cleanNote, cleanPatientLabel, isReferralChannel, isReferralStatus } from '@/lib/doctor-reported/referrals'

export async function saveDoctorReportedReferral(input: {
  patientLabel?: string
  channel: string
  status: string
  note?: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await getPortalContext()
  if (!ctx?.doctor?.id) return { ok: false, error: 'Please log in as a doctor.' }
  if (!isReferralChannel(input.channel) || !isReferralStatus(input.status)) {
    return { ok: false, error: 'Choose how they reached you and where it stands.' }
  }
  const admin = createAdminClient() as any
  const saved = await admin.from('doctor_reported_referrals').insert({
    doctor_id: ctx.doctor.id,
    patient_label: cleanPatientLabel(input.patientLabel),
    channel: input.channel,
    status: input.status,
    reported_by: 'doctor',
    note: cleanNote(input.note),
  })
  if (saved.error) return { ok: false, error: 'That report could not be saved yet.' }
  revalidatePath('/doctor')
  revalidatePath('/admin/lead-tracker')
  return { ok: true }
}
