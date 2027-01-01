import { siteUrl } from '../leads/config.ts'
import { containsHealthWords } from '../leads/validate.ts'
import { DOCTOR_SMS_CONSENT_V1, PATIENT_SMS_CONSENT_V1, PATIENT_SMS_CONSENT_VERSION } from './consent.ts'

export { DOCTOR_SMS_CONSENT_V1, PATIENT_SMS_CONSENT_V1, PATIENT_SMS_CONSENT_VERSION }

function ascii(value: string | null | undefined): string {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function clip(value: string | null | undefined, max: number): string {
  const clean = ascii(value)
  return clean.length <= max ? clean : clean.slice(0, max)
}

function sameParty(practice: string | null | undefined, doctorLast: string | null | undefined): boolean {
  const place = ascii(practice).toLowerCase()
  const last = ascii(doctorLast).toLowerCase()
  if (!place) return true
  if (!last) return false
  return place === last || place === `dr. ${last}` || place === `dr ${last}`
}

export function patientRequestConfirm(input: {
  patientFirst: string
  doctorLast: string
  practice: string
  /** Practice-first listings pass the practice name. Lead listings omit this. */
  recipient?: string | null
}): string {
  const first = clip(input.patientFirst, 20)
  const recipient = clip(input.recipient, 60)
  if (recipient) {
    return `NeuroChiro: Hi ${first}, your request was sent to ${recipient}. Their office will reach out soon, usually within 1 business day. Reply STOP to opt out, HELP for help.`
  }
  const last = clip(input.doctorLast, 20)
  const atPractice = sameParty(input.practice, input.doctorLast) ? '' : ` at ${clip(input.practice, 30)}`
  return `NeuroChiro: Hi ${first}, your request was sent to Dr. ${last}${atPractice}. Their office will reach out soon, usually within 1 business day. Reply STOP to opt out, HELP for help.`
}

function noteLine(message: string | null | undefined): string {
  if (!message || !ascii(message)) return ''
  if (containsHealthWords(message)) return ''
  const clean = ascii(message)
  const note = clean.length <= 60 ? clean : `${clean.slice(0, 57)}...`
  return note
}

/** Office text for a Your NeuroChiro visit request. Says patient. */
export function communityVisitOfficeText(input: {
  name: string | null
  phone: string | null
  email: string | null
  bestTime: string | null
  note: string | null
  detailsUrl?: string | null
}): string {
  const name = ascii(input.name) || 'A patient'
  const contact = ascii(input.phone) || ascii(input.email)
  const who = contact ? `${name}, ${contact}` : name
  const parts = [`NeuroChiro: New patient visit request. ${who}.`]
  const when = ascii(input.bestTime)
  if (when) parts.push(`Best time: ${when}.`)
  const note = noteLine(input.note)
  if (note) parts.push(`Note: ${note}.`)
  const details = input.detailsUrl && input.detailsUrl.startsWith('https://neurochiro.co/')
    ? input.detailsUrl
    : 'https://neurochiro.co/doctor/visit-requests'
  parts.push(`Please reach out within 24 hrs. Open their card: ${details} Reply STOP to opt out.`)
  return parts.join(' ')
}

export function outcomeLinks(token: string | null | undefined): string {
  const base = `${siteUrl()}/api/contact-request/acknowledge?token=${encodeURIComponent(token || '')}`
  return `Called: ${base}&pick=called Booked: ${base}&pick=booked Voicemail: ${base}&pick=voicemail Not a fit: ${base}&pick=not_a_fit`
}

export function doctorNewLead(input: {
  patientName: string
  patientPhone: string
  patientEmail: string
  bestTime: string
  note: string
  acknowledgeToken?: string | null
}): string {
  const name = ascii(input.patientName)
  const contact = ascii(input.patientPhone) || ascii(input.patientEmail)
  const who = contact ? `${name}, ${contact}` : name
  const parts = [`NeuroChiro: New request. ${who}.`]
  const when = ascii(input.bestTime)
  if (when) parts.push(`Best time: ${when}.`)
  const note = noteLine(input.note)
  if (note) parts.push(`Note: ${note}.`)
  parts.push('Please reach out today.')
  if (input.acknowledgeToken) parts.push(outcomeLinks(input.acknowledgeToken))
  else parts.push(`Details: ${siteUrl()}/doctor/leads`)
  parts.push('Reply STOP to opt out.')
  return parts.join(' ')
}

export function doctorLeadReminder(input: {
  patientName: string
  patientPhone: string
  hoursWaiting: number
  acknowledgeToken?: string | null
  kind?: 'reminder' | 'voicemail' | 'not_yet'
}): string {
  const name = ascii(input.patientName) || 'A patient'
  const phone = ascii(input.patientPhone)
  const who = phone ? `${name}, ${phone}` : name
  const lead = input.kind === 'voicemail'
    ? `NeuroChiro: ${who} is still waiting after voicemail.`
    : input.kind === 'not_yet'
      ? `NeuroChiro: ${who} says the office has not reached them yet.`
      : `NeuroChiro: ${who} is still waiting (about ${Math.max(1, Math.round(input.hoursWaiting))} hours).`
  const parts = [lead]
  if (input.acknowledgeToken) parts.push(outcomeLinks(input.acknowledgeToken))
  else parts.push(`Details: ${siteUrl()}/doctor/leads`)
  parts.push('Reply STOP to opt out.')
  return parts.join(' ')
}

export function patientCheckinText(input: {
  patientFirst: string
  practice: string
  checkinToken: string
}): string {
  const first = clip(input.patientFirst, 20) || 'there'
  const practice = clip(input.practice, 40) || 'the office'
  const yes = `${siteUrl()}/api/contact-request/checkin?token=${encodeURIComponent(input.checkinToken)}&answer=reached`
  const no = `${siteUrl()}/api/contact-request/checkin?token=${encodeURIComponent(input.checkinToken)}&answer=not_yet`
  return `NeuroChiro: Hi ${first}, did ${practice} reach you? Yes: ${yes} Not yet: ${no} Reply STOP to opt out, HELP for help.`
}

/** Public request-form link for a directory profile. Falls back to the profile, then the site. */
export function waitlistRequestLink(profileUrl: string): string {
  try {
    const url = new URL(profileUrl)
    if (url.protocol === 'https:' && url.hostname === 'neurochiro.co') {
      const slug = url.pathname.replace(/^\/directory\//, '').replace(/\/$/, '')
      if (url.pathname.startsWith('/directory/') && slug && !slug.includes('/')) {
        return `https://neurochiro.co/contact-request?doctor=${slug}&source=doctor_joined`
      }
      if (url.pathname.startsWith('/contact-request')) return url.toString()
      if (url.pathname === '/directory' || url.pathname.startsWith('/directory/')) {
        return `https://neurochiro.co${url.pathname}`
      }
    }
  } catch {
    return 'https://neurochiro.co'
  }
  return 'https://neurochiro.co'
}

/** Waitlist alert when a doctor joins nearby. The link is always neurochiro.co. */
export function waitlistDoctorJoinedText(doctorName: string, city: string, profileUrl: string): string {
  const name = ascii(doctorName).slice(0, 40) || 'A NeuroChiro doctor'
  const place = ascii(city).slice(0, 32) || 'your area'
  const link = waitlistRequestLink(profileUrl)
  return `NeuroChiro: New doctor near you: ${name}, ${place}. ${link} Reply STOP to opt out.`
}
