'use server'

import { checkAdminAuth } from '@/lib/admin-auth'
import { lookupAreaDemand } from '@/lib/lead-tracker/load'
import { createAdminClient } from '@/lib/supabase-admin'
import { cleanNote, cleanPatientLabel, isReferralChannel, isReferralStatus } from '@/lib/doctor-reported/referrals'
import { revalidatePath } from 'next/cache'

export async function lookupLeadDemand(query: string) {
  try {
    await checkAdminAuth()
  } catch {
    return { error: 'Admin login required.' }
  }
  return lookupAreaDemand(query)
}

export async function saveAdminReportedReferral(input: {
  id?: string
  doctorId: string
  patientLabel?: string
  channel: string
  status: string
  note?: string
  reportedAt?: string
}) {
  try {
    await checkAdminAuth()
  } catch {
    return { error: 'Admin login required.' }
  }
  if (!/^[0-9a-f-]{36}$/i.test(input.doctorId)) return { error: 'Choose a doctor.' }
  if (!isReferralChannel(input.channel) || !isReferralStatus(input.status)) return { error: 'Choose a channel and status.' }
  const admin = createAdminClient() as any
  const row = {
    doctor_id: input.doctorId,
    patient_label: cleanPatientLabel(input.patientLabel),
    channel: input.channel,
    status: input.status,
    note: cleanNote(input.note),
    reported_by: 'admin',
    reported_at: input.reportedAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  const saved = input.id
    ? await admin.from('doctor_reported_referrals').update(row).eq('id', input.id)
    : await admin.from('doctor_reported_referrals').insert(row)
  if (saved.error) return { error: saved.error.message || 'Could not save that report.' }
  revalidatePath('/admin/lead-tracker')
  return { ok: true }
}
