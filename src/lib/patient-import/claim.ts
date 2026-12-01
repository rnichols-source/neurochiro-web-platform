import 'server-only'
import { cookies } from 'next/headers'
import { createServerSupabase } from '@/lib/supabase-server'
import { isStoredCommunityRole } from '@/lib/community/logic'
import { INVITE_COOKIE } from './invite-cookie.ts'
import { patientDb, readInviteToken } from './server.ts'

export type InviteView = {
  recordId: string
  doctorId: string
  status: string
  firstName: string
  email: string
  clinicName: string
  doctorName: string
  consentRecorded: boolean
  viewerEmail: string | null
  viewerIsPatient: boolean
}

/** Loads the invite named by the cookie. Returns null if the link is not genuine or the record is gone. */
export async function loadInviteFromCookie(): Promise<InviteView | null> {
  const jar = await cookies()
  const token = jar.get(INVITE_COOKIE)?.value || ''
  const recordId = readInviteToken(token)
  if (!recordId) return null
  const admin = patientDb()
  const rec = await admin.from('patient_import_records')
    .select('id, doctor_id, status, first_name, email, patient_consent')
    .eq('id', recordId).maybeSingle()
  if (!rec.data?.id) return null
  const doc = await admin.from('doctors').select('clinic_name, first_name, last_name').eq('id', rec.data.doctor_id).maybeSingle()
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  let viewerIsPatient = false
  if (user) {
    const profile = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle()
    viewerIsPatient = isStoredCommunityRole(profile.data?.role)
  }
  const doctorName = [doc.data?.first_name, doc.data?.last_name].filter(Boolean).join(' ')
  return {
    recordId: rec.data.id,
    doctorId: rec.data.doctor_id,
    status: rec.data.status,
    firstName: rec.data.first_name || '',
    email: rec.data.email || '',
    clinicName: doc.data?.clinic_name || (doctorName ? `Dr. ${doctorName}` : 'Your chiropractic office'),
    doctorName: doctorName ? `Dr. ${doctorName}` : '',
    consentRecorded: Boolean(rec.data.patient_consent?.version),
    viewerEmail: user?.email || null,
    viewerIsPatient,
  }
}

export async function clearInviteCookie() {
  const jar = await cookies()
  jar.delete(INVITE_COOKIE)
}
