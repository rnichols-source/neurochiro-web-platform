/**
 * "Share your chiropractor" and "find a doctor for family in another city".
 * Pure: builds the friendly text a patient sends, and the neurochiro.co profile link inside it.
 * The link always points at the public profile on neurochiro.co and carries tags so scans and shares can be counted.
 */
import { smsHref, type ShareChannel } from '../doctor/share.ts'

export { smsHref }
export type { ShareChannel }

export const PATIENT_SHARE_SITE = 'https://neurochiro.co'

/** mine: a patient shares the doctor they already see. family: a patient picks a doctor for someone in another city. */
export type PatientShareMode = 'mine' | 'family'

export type PatientShareDoctor = {
  name: string
  clinic: string | null
  place: string
  slug: string
}

export function isSafeSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,120}$/.test(value)
}

export function patientProfileUrl(slug: string, mode: PatientShareMode, channel: ShareChannel): string {
  const safe = isSafeSlug(slug) ? slug : ''
  const base = safe ? `${PATIENT_SHARE_SITE}/directory/${safe}` : `${PATIENT_SHARE_SITE}/directory`
  const params = new URLSearchParams({
    utm_source: 'patient_share',
    utm_medium: channel,
    utm_campaign: mode === 'mine' ? 'my_doctor' : 'family_finder',
  })
  if (safe) params.set('utm_content', safe)
  return `${base}?${params.toString()}`
}

function who(doctor: PatientShareDoctor): string {
  const name = doctor.name.trim()
  const clinic = (doctor.clinic || '').trim()
  const atClinic = clinic && clinic.toLowerCase() !== name.toLowerCase() ? ` at ${clinic}` : ''
  return `${name}${atClinic}`
}

export function patientShareMessage(doctor: PatientShareDoctor, mode: PatientShareMode, channel: ShareChannel): string {
  const url = patientProfileUrl(doctor.slug, mode, channel)
  const place = doctor.place.trim()
  if (mode === 'mine') {
    return `Hi! I go to ${who(doctor)}${place ? ` in ${place}` : ''} and thought of you. Here is their profile, where you can learn more and ask for an appointment: ${url}`
  }
  return `Hi! I found a nervous system chiropractor${place ? ` in ${place}` : ''} for you: ${who(doctor)}. Take a look at their profile and ask for an appointment: ${url}`
}

/** Keeps a typed search short and free of characters that mean something to the search filter. */
export function cleanShareQuery(value: string): string {
  return value.replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)
}
