/**
 * The onboarding video series, in order. One place for titles, which parts a
 * member must finish, and where the video files are hosted.
 *
 * The files are not hosted yet. Set ONBOARDING_VIDEO_BASE_URL on the server
 * (no NEXT_PUBLIC_ prefix needed, the page reads it per request) to the folder
 * that holds part1.mp4 to part8.mp4. Until then the page says the videos are
 * being added and nobody can finish them, so no email goes out early.
 */

export type OnboardingVideoPart = {
  part: number
  title: string
  /** File name inside the hosting folder. */
  file: string
}

export const ONBOARDING_VIDEO_PARTS: OnboardingVideoPart[] = [
  { part: 1, title: 'Why NeuroChiro works', file: 'part1.mp4' },
  { part: 2, title: 'How patients find you', file: 'part2.mp4' },
  { part: 3, title: 'Your profile and the request button', file: 'part3.mp4' },
  { part: 4, title: 'Requests: Today, People and text alerts', file: 'part4.mp4' },
  { part: 5, title: 'Network: refer a doctor and Share a doctor', file: 'part5.mp4' },
  { part: 6, title: 'Your two interviews', file: 'part6.mp4' },
  { part: 7, title: 'Your website badge and team logins', file: 'part7.mp4' },
  { part: 8, title: "What's coming in 2027", file: 'part8.mp4' },
]

/**
 * Parts a member must finish before the interview links email goes out.
 * All eight, because part 6 tells members "once you finish all of these
 * onboarding videos". Part 8 is a short heads up, but the promise is "all".
 */
export const REQUIRED_PARTS: number[] = ONBOARDING_VIDEO_PARTS.map((item) => item.part)

/** A video counts as watched once playback reaches this share of its length. */
export const WATCHED_FRACTION = 0.9

/** Portal page where members watch the series. Used in welcome email and text. */
export const ONBOARDING_VIDEOS_URL = 'https://neurochiro.co/doctor/welcome-videos'

/** A claim with no send result after this long is treated as a crashed attempt and may be retried. */
export const CLAIM_STALE_MS = 15 * 60 * 1000

/** Returns a clean https base URL with no trailing slash, or null when hosting is not configured. */
export function normalizeVideoBase(raw: string | undefined | null): string | null {
  const text = (raw || '').trim()
  if (!text) return null
  if (!/^https:\/\//i.test(text)) return null
  return text.replace(/\/+$/, '')
}

export function videoUrlFor(part: number, base: string | null): string | null {
  if (!base) return null
  const item = ONBOARDING_VIDEO_PARTS.find((entry) => entry.part === part)
  if (!item) return null
  return `${base}/${item.file}`
}

export function isValidPart(part: unknown): part is number {
  return typeof part === 'number' && Number.isInteger(part) && ONBOARDING_VIDEO_PARTS.some((item) => item.part === part)
}
