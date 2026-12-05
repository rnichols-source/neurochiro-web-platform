/**
 * UTM-tagged links to neurochiro.co.
 *
 * Every link we hand out (Instagram DMs and posts, emails, member badges)
 * goes to www.neurochiro.co and carries utm_source and utm_medium so Vercel
 * Web Analytics can split traffic by where it came from.
 *
 * Format: https://www.neurochiro.co/<path>?utm_source=<where>&utm_medium=<how>&utm_campaign=<what>&utm_content=<detail>
 */

export const SITE_URL = 'https://www.neurochiro.co'

export type UtmParams = {
  source: string
  medium: string
  campaign?: string
  content?: string
  term?: string
}

export type InstagramMedium = 'dm' | 'post' | 'story' | 'bio' | 'comment' | 'reel'

const CITY_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*-[a-z]{2}$/

/** UTM values are lowercase letters, digits, underscore, hyphen. Anything else becomes an underscore. */
export function cleanUtm(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60)
}

/** Adds UTM tags to a path or URL. Existing utm_* params are replaced, other params and the hash are kept. */
export function withUtm(pathOrUrl: string, params: UtmParams): string {
  const url = new URL(pathOrUrl, SITE_URL)
  if (url.origin !== SITE_URL) throw new Error(`Only ${SITE_URL} links can be tagged`)
  for (const key of [...url.searchParams.keys()]) {
    if (key.startsWith('utm_')) url.searchParams.delete(key)
  }
  const source = cleanUtm(params.source)
  const medium = cleanUtm(params.medium)
  if (!source || !medium) throw new Error('utm source and medium are required')
  url.searchParams.set('utm_source', source)
  url.searchParams.set('utm_medium', medium)
  for (const [key, value] of [
    ['utm_campaign', params.campaign],
    ['utm_content', params.content],
    ['utm_term', params.term],
  ] as const) {
    const cleaned = value ? cleanUtm(value) : ''
    if (cleaned) url.searchParams.set(key, cleaned)
  }
  return url.toString()
}

/** Link to a city page, e.g. boise-id. Throws on a slug that is not city-state shaped. */
export function cityPageUrl(citySlug: string, params: UtmParams): string {
  const slug = citySlug.trim().toLowerCase()
  if (!CITY_SLUG.test(slug)) throw new Error(`Not a city slug: ${citySlug}`)
  return withUtm(`/chiropractor/${slug}`, params)
}

/** City page link for an Instagram DM, post, story, bio, comment or reel. The city goes in utm_content. */
export function instagramCityLink(citySlug: string, medium: InstagramMedium, campaign = 'city_page'): string {
  return cityPageUrl(citySlug, { source: 'instagram', medium, campaign, content: citySlug })
}

/** Any other page on the site for Instagram, e.g. /directory or /quiz. */
export function instagramPageLink(path: string, medium: InstagramMedium, campaign: string): string {
  return withUtm(path, { source: 'instagram', medium, campaign })
}
