/**
 * Extra intake details for a NeuroChiro TV office. Pure: safe in server code, client code and node tests.
 * Custom offices fill in all of it. Every office can give a booking link, which is where a non-member's QR codes go
 * instead of a NeuroChiro profile.
 */

export type TvIntakeExtra = {
  bookingUrl: string | null
  googleReviewUrl: string | null
  instagramUrl: string | null
  facebookUrl: string | null
  otherSocial: string | null
  hours: string | null
  teamNotes: string | null
  /** Storage paths in the private tv-logos bucket. */
  photoPaths: string[]
}

export const EMPTY_EXTRA: TvIntakeExtra = { bookingUrl: null, googleReviewUrl: null, instagramUrl: null, facebookUrl: null, otherSocial: null, hours: null, teamNotes: null, photoPaths: [] }
export const MAX_PHOTOS = 6

/** An https link, or null. A bare domain gets https:// added. Anything else (javascript:, http:, data:) is dropped. */
export function cleanUrl(value: unknown): string | null {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw || raw.length > 400 || /\s/.test(raw)) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'https:' || !url.hostname.includes('.')) return null
    return url.toString()
  } catch {
    return null
  }
}

/** "@thefoundry" or a profile link becomes a full https link on the right site. */
export function socialUrl(value: unknown, site: 'instagram' | 'facebook'): string | null {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return null
  if (/^@?[A-Za-z0-9._-]{1,60}$/.test(raw)) return `https://www.${site}.com/${raw.replace(/^@/, '')}`
  const url = cleanUrl(raw)
  return url && new URL(url).hostname.replace(/^www\./, '').endsWith(`${site}.com`) ? url : null
}

function clip(value: unknown, max: number): string | null {
  const v = typeof value === 'string' ? value.trim().slice(0, max) : ''
  return v || null
}

export function parseExtra(raw: unknown): TvIntakeExtra {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  return {
    bookingUrl: cleanUrl(r.bookingUrl),
    googleReviewUrl: cleanUrl(r.googleReviewUrl),
    instagramUrl: cleanUrl(r.instagramUrl),
    facebookUrl: cleanUrl(r.facebookUrl),
    otherSocial: clip(r.otherSocial, 300),
    hours: clip(r.hours, 600),
    teamNotes: clip(r.teamNotes, 1500),
    photoPaths: Array.isArray(r.photoPaths) ? r.photoPaths.filter((p): p is string => typeof p === 'string' && p.length < 200).slice(0, MAX_PHOTOS) : [],
  }
}

/** Plain text for the notes column and the owner email, so the details survive even before the migration runs. */
export function extraSummary(extra: TvIntakeExtra): string {
  const lines = [
    extra.bookingUrl && `Booking link: ${extra.bookingUrl}`,
    extra.googleReviewUrl && `Google review link: ${extra.googleReviewUrl}`,
    extra.instagramUrl && `Instagram: ${extra.instagramUrl}`,
    extra.facebookUrl && `Facebook: ${extra.facebookUrl}`,
    extra.otherSocial && `Other social: ${extra.otherSocial}`,
    extra.hours && `Hours: ${extra.hours}`,
    extra.teamNotes && `Team: ${extra.teamNotes}`,
    extra.photoPaths.length > 0 && `Photos uploaded: ${extra.photoPaths.length}`,
  ].filter(Boolean)
  return lines.join('\n')
}

const MARK = '--- Intake details ---'

/** Replaces the generated details block in notes, keeping what the office typed. */
export function notesWithExtra(notes: string | null, extra: TvIntakeExtra): string | null {
  const typed = (notes || '').split(MARK)[0].trim()
  const block = extraSummary(extra)
  return [typed, block ? `${MARK}\n${block}` : ''].filter(Boolean).join('\n\n') || null
}
