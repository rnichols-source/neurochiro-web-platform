'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { communityMemberCopy } from '@/lib/doctor/places'
import { searchForCurrentDoctor, searchShareableForCurrentDoctor, submitReferral } from '@/lib/referrals/data'
import { placeLabel } from '@/lib/referrals/pure'
import { isDoctorPubliclyVisible } from '@/lib/directory/visibility'
import { listingDisplayName } from '@/lib/listing-display'
import type { ShareChannel } from '@/lib/doctor/share'

export type DoctorHit = {
  id: string
  name: string
  clinic: string | null
  place: string
  miles: number | null
  unavailable: string | null
}

export async function searchNetworkDoctors(query: string): Promise<{
  label: string
  note: string
  choices: string[]
  doctors: DoctorHit[]
}> {
  const result = await searchForCurrentDoctor({ query, acceptingOnly: false })
  if (!result) return { label: '', note: 'Sign in to search.', choices: [], doctors: [] }
  return {
    label: result.label,
    note: result.note,
    choices: (result.choices || []).map((place) => placeLabel(place)),
    doctors: result.doctors.slice(0, 20).map((doctor) => ({
      id: doctor.id,
      name: `Dr. ${doctor.firstName} ${doctor.lastName}`.replace(/\s+/g, ' ').trim(),
      clinic: doctor.clinicName,
      place: [doctor.city, doctor.state, doctor.country && doctor.country !== 'US' ? doctor.country : null].filter(Boolean).join(', '),
      miles: doctor.distanceMiles,
      unavailable: doctor.unavailableReason || null,
    })),
  }
}

export async function sendWarmIntro(input: {
  receivingDoctorId: string
  firstName: string
  lastInitial: string
  phone: string
  email: string
  reason: string
  consent: boolean
}): Promise<{ ok: boolean; message: string }> {
  const result = await submitReferral({
    receivingDoctorId: input.receivingDoctorId,
    patientFirstName: input.firstName,
    patientLastInitial: input.lastInitial,
    patientPhone: input.phone,
    patientEmail: input.email,
    reason: input.reason,
    urgency: 'routine',
    consentConfirmed: input.consent,
  })
  if (!result.success) return { ok: false, message: communityMemberCopy(result.error || 'Could not send that intro.') }
  revalidatePath('/doctor/network')
  revalidatePath('/doctor')
  return { ok: true, message: communityMemberCopy(result.message || `Sent to ${result.receiverName || 'that doctor'}.`) }
}

export async function setOpenToStudents(open: boolean): Promise<{ ok: boolean }> {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false }
  const admin = createAdminClient() as any
  const updated = await admin.from('doctors').update({ accepts_student_messages: open }).eq('user_id', user.id)
  if (updated.error) return { ok: false }
  revalidatePath('/doctor/network/students')
  return { ok: true }
}

/** Farthest a doctor can be and still be called near the person. */
const SHARE_RADIUS_MILES = 100

export type ShareHit = {
  id: string
  name: string
  clinic: string | null
  place: string
  miles: number | null
  slug: string
}

/** Nearest public NeuroChiro listings for a place, for the Share a doctor card. Nothing hidden or unverified. */
export async function findDoctorsToShare(query: string): Promise<{
  label: string
  note: string
  choices: string[]
  doctors: ShareHit[]
  referrerSlug: string | null
}> {
  const area = query.trim()
  if (!area) return { label: '', note: 'Type a city, state, or zip.', choices: [], doctors: [], referrerSlug: null }
  const found = await searchShareableForCurrentDoctor(area)
  if (!found) return { label: '', note: 'Sign in to search.', choices: [], doctors: [], referrerSlug: null }
  const { result, referrerSlug } = found
  // "Near you" has to be true. Farther doctors are left out and the card offers the area search instead.
  const top = result.doctors
    .filter((doctor) => !doctor.unavailableReason)
    .filter((doctor) => doctor.distanceMiles == null || doctor.distanceMiles <= SHARE_RADIUS_MILES)
    .slice(0, 12)
  const ids = top.map((doctor) => doctor.id)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: any[] = ids.length
    ? ((await admin
        .from('doctors')
        .select('id, slug, first_name, last_name, clinic_name, listing_format, verification_status, user_id, is_approved, is_founding_member, membership_tier, paid_at, is_test')
        .in('id', ids)).data || [])
    : []
  const byId = new Map(rows.map((row) => [row.id, row]))
  const doctors: ShareHit[] = []
  for (const doctor of top) {
    const row = byId.get(doctor.id)
    if (!row || !row.slug || !isDoctorPubliclyVisible(row)) continue
    doctors.push({
      id: doctor.id,
      name: listingDisplayName(row),
      clinic: row.clinic_name || null,
      place: [doctor.city, doctor.state, doctor.country && doctor.country !== 'US' ? doctor.country : null].filter(Boolean).join(', '),
      miles: doctor.distanceMiles,
      slug: row.slug,
    })
    if (doctors.length >= 6) break
  }
  return {
    label: result.label,
    note: result.note,
    choices: (result.choices || []).map((place) => placeLabel(place)),
    doctors,
    referrerSlug,
  }
}

const SHARE_CHANNELS: ShareChannel[] = ['sms', 'copy', 'share']

/** Logs a share so the sharing doctor can get credit. Never blocks the share itself. */
export async function logDoctorShare(input: { doctorId: string | null; channel: ShareChannel; area: string }): Promise<{ ok: boolean }> {
  try {
    if (!SHARE_CHANNELS.includes(input.channel)) return { ok: false }
    const supabase = createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { ok: false }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = createAdminClient() as any
    const { data: me } = await admin.from('doctors').select('id, slug').eq('user_id', user.id).maybeSingle()
    if (!me) return { ok: false }
    const shared = input.doctorId && /^[0-9a-f-]{36}$/i.test(input.doctorId) ? input.doctorId : null
    const { error } = await admin.from('analytics_events').insert({
      doctor_id: shared || me.id,
      event_type: shared ? 'doctor_share' : 'doctor_share_area',
      source: 'doctor_share',
      metadata: {
        referrer_doctor_id: me.id,
        referrer_slug: me.slug || null,
        channel: input.channel,
        area: input.area.trim().slice(0, 120),
      },
    })
    return { ok: !error }
  } catch {
    return { ok: false }
  }
}
