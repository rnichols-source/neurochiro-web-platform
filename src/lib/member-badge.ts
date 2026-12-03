import { SITE_URL, withUtm } from './utm-links.ts'

/**
 * "Find me on NeuroChiro" badge for a member's own website.
 *
 * The badge is a small image hosted on neurochiro.co that links to the
 * member's profile. Every click carries UTM tags, so it shows up in analytics
 * as utm_source=member_site, utm_medium=badge, utm_campaign=<member slug>.
 * The link is a normal followed link, so it is also a backlink to the profile.
 */

export type BadgeVariant = 'light' | 'dark'

export const BADGE_SIZE = { width: 220, height: 60 } as const

export const BADGE_IMAGE_PATH: Record<BadgeVariant, string> = {
  light: '/badges/find-me-on-neurochiro-light.png',
  dark: '/badges/find-me-on-neurochiro-dark.png',
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function isBadgeSlug(slug: string | null | undefined): slug is string {
  return !!slug && SLUG.test(slug)
}

export function badgeLinkUrl(slug: string, medium: 'badge' | 'text_link' = 'badge'): string {
  if (!isBadgeSlug(slug)) throw new Error('A public profile slug is required')
  return withUtm(`/directory/${slug}`, { source: 'member_site', medium, campaign: slug })
}

export function badgeImageUrl(variant: BadgeVariant): string {
  return `${SITE_URL}${BADGE_IMAGE_PATH[variant]}`
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Copy-paste HTML for one badge variant. `label` is the doctor or practice name, used for alt text. */
export function badgeHtml(slug: string, variant: BadgeVariant, label: string): string {
  const name = escapeHtml(label.replace(/\s+/g, ' ').trim()) || 'this doctor'
  return (
    `<a href="${escapeHtml(badgeLinkUrl(slug))}" target="_blank" rel="noopener">` +
    `<img src="${badgeImageUrl(variant)}" width="${BADGE_SIZE.width}" height="${BADGE_SIZE.height}" ` +
    `alt="Find ${name} on NeuroChiro" style="border:0;max-width:100%;height:auto" /></a>`
  )
}

/** Plain text link for sites that only allow links, not images. */
export function badgeTextHtml(slug: string): string {
  return `<a href="${escapeHtml(badgeLinkUrl(slug, 'text_link'))}" target="_blank" rel="noopener">Find me on NeuroChiro</a>`
}
