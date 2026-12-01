/** Share a doctor: plain text a member doctor can text or paste to someone in another area. */

export const SHARE_SITE = 'https://neurochiro.co'

export type ShareChannel = 'sms' | 'copy' | 'share'

export type ShareDoctor = {
  name: string
  clinic: string | null
  place: string
  slug: string
}

/** utm_campaign must be a short, URL-safe slug that names the doctor who shared. */
export function shareCampaign(referrerSlug: string | null | undefined): string {
  const clean = (referrerSlug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
  return clean || 'member'
}

function withUtm(url: string, channel: ShareChannel, referrerSlug: string | null | undefined): string {
  const params = new URLSearchParams({
    utm_source: 'doctor_share',
    utm_medium: channel,
    utm_campaign: shareCampaign(referrerSlug),
  })
  return `${url}${url.includes('?') ? '&' : '?'}${params.toString()}`
}

export function shareProfileUrl(slug: string, channel: ShareChannel, referrerSlug: string | null | undefined): string {
  return withUtm(`${SHARE_SITE}/directory/${encodeURIComponent(slug)}`, channel, referrerSlug)
}

export function shareAreaUrl(area: string, channel: ShareChannel, referrerSlug: string | null | undefined): string {
  const location = area.trim()
  const base = location ? `${SHARE_SITE}/directory?location=${encodeURIComponent(location)}` : `${SHARE_SITE}/directory`
  return withUtm(base, channel, referrerSlug)
}

function who(doctor: ShareDoctor): string {
  const clinic = (doctor.clinic || '').trim()
  const atClinic = clinic && clinic.toLowerCase() !== doctor.name.trim().toLowerCase() ? ` at ${clinic}` : ''
  const place = doctor.place.trim() ? ` in ${doctor.place.trim()}` : ''
  return `${doctor.name.trim()}${atClinic}${place}`
}

export function doctorShareMessage(doctor: ShareDoctor, channel: ShareChannel, referrerSlug: string | null | undefined): string {
  return `Here's a nervous system chiropractor near you from the NeuroChiro network: ${who(doctor)}. You can see their profile and request an appointment here: ${shareProfileUrl(doctor.slug, channel, referrerSlug)}`
}

export function areaShareMessage(area: string, channel: ShareChannel, referrerSlug: string | null | undefined): string {
  const place = area.trim()
  return `Here's where you can find a nervous system chiropractor${place ? ` near ${place}` : ''} in the NeuroChiro network: ${shareAreaUrl(place, channel, referrerSlug)}`
}

/** iPhones read `sms:&body=`. Android and most others read `sms:?body=`. */
export function smsHref(body: string, userAgent: string): string {
  const ios = /iPad|iPhone|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && /Mobile/i.test(userAgent))
  return `sms:${ios ? '&' : '?'}body=${encodeURIComponent(body)}`
}
