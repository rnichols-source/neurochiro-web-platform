/**
 * The onboarding video series, in order. One place for titles, which parts a
 * member must finish, and the Unlisted Vimeo embeds that play them.
 *
 * The IDs and hashes live here, so the page does not need an env var.
 * Embeds use https://player.vimeo.com/video/{id}?h={hash}.
 */

export type OnboardingVideoPart = {
  part: number
  title: string
  vimeoId: string
  vimeoHash: string
}

export const ONBOARDING_VIDEO_PARTS: OnboardingVideoPart[] = [
  { part: 1, title: 'Why NeuroChiro works', vimeoId: '1252499495', vimeoHash: '414aca2e23' },
  { part: 2, title: 'How patients find you', vimeoId: '1252499496', vimeoHash: '6975cfe57d' },
  { part: 3, title: 'Your profile and the request button', vimeoId: '1252499498', vimeoHash: '8f8816bdf9' },
  { part: 4, title: 'Requests: Today, People and text alerts', vimeoId: '1252499494', vimeoHash: '24c42d06eb' },
  { part: 5, title: 'Network: refer a doctor and Share a doctor', vimeoId: '1252499502', vimeoHash: '2fb2f5942e' },
  { part: 6, title: 'Your two interviews', vimeoId: '1252499504', vimeoHash: '96c235f9af' },
  { part: 7, title: 'Your website badge and team logins', vimeoId: '1252499505', vimeoHash: '7c9e950e31' },
  { part: 8, title: "What's coming in 2027", vimeoId: '1252499514', vimeoHash: '3a0ac7d08f' },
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

/** Unlisted Vimeo embed URL, or null when the part is unknown. */
export function vimeoEmbedUrlFor(part: number): string | null {
  const item = ONBOARDING_VIDEO_PARTS.find((entry) => entry.part === part)
  if (!item) return null
  return `https://player.vimeo.com/video/${item.vimeoId}?h=${item.vimeoHash}`
}

export function isValidPart(part: unknown): part is number {
  return typeof part === 'number' && Number.isInteger(part) && ONBOARDING_VIDEO_PARTS.some((item) => item.part === part)
}
