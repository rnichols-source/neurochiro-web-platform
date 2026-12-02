/**
 * What the welcome email says about the built profile. Pure: it reads the doctor row as it is
 * after the profile step, so every line is true of the saved listing, never of a plan.
 */

export type WelcomeProfile = {
  /** First names of other owners, like "Dr. Jocelyn". Empty for a solo listing. */
  coOwners: string[]
  /** True when the listing came from the practice's own website. */
  fromWebsite: boolean
  /** Short phrases for "I built the listing from your website: ...". */
  built: string[]
  /** Things the doctor should check, written as full sentences. */
  checks: string[]
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function filled(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.length > 0
  if (value && typeof value === 'object') return Object.keys(value).length > 0
  return text(value).length > 0
}

function firstWord(value: string): string {
  return value.replace(/^dr\.?\s+/i, '').replace(/,.*$/, '').trim().split(/\s+/)[0] || ''
}

/** Other owners on a practice listing, as "Dr. First". The account holder is left out. */
export function coOwnerFirstNames(row: Record<string, unknown>): string[] {
  const owners = Array.isArray(row.co_owners) ? row.co_owners : []
  const holder = firstWord(text(row.first_name)).toLowerCase()
  const names: string[] = []
  for (const owner of owners) {
    const first = firstWord(text((owner as Record<string, unknown> | null)?.name))
    if (!first || first.toLowerCase() === holder) continue
    const label = `Dr. ${first}`
    if (!names.includes(label)) names.push(label)
  }
  return names
}

function owners(row: Record<string, unknown>): Record<string, unknown>[] {
  return Array.isArray(row.co_owners) ? row.co_owners.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object') : []
}

function words(count: number): string {
  return ['no', 'one', 'two', 'three', 'four', 'five', 'six'][count] || String(count)
}

function priceLabel(value: string): string {
  return value.replace(/[\u2013\u2014]/g, ' to ').replace(/\s+/g, ' ').trim()
}

export function welcomeProfileFor(
  row: Record<string, unknown>,
  /** Fields the profile build filled, from its report. The clinic name is listed only when the build found it on the website. */
  filledFields: readonly string[] = [],
): WelcomeProfile {
  const team = owners(row)
  const teamPhotos = team.filter((owner) => filled(owner.photo_url)).length
  const teamBios = team.filter((owner) => filled(owner.bio)).length
  const coOwners = coOwnerFirstNames(row)
  const built: string[] = []

  if (filled(row.clinic_name) && filledFields.includes('clinic_name')) built.push('your clinic name')
  if (filled(row.address) && filled(row.latitude) && filled(row.longitude)) built.push('address and map pin')
  else if (filled(row.address)) built.push('address')
  if (filled(row.booking_url)) built.push('booking link')
  if (team.length >= 2 && teamPhotos >= 2 && teamBios >= 2) {
    built.push(team.length === 2 ? 'both of your photos and bios' : `all ${words(team.length)} of your photos and bios`)
  } else if (filled(row.photo_url)) {
    built.push(filled(row.bio) ? 'your photo and bio' : 'your photo')
  } else if (filled(row.bio)) {
    built.push('your bio')
  }
  if (coOwners.length === 1) built.push(`${coOwners[0]} as your co-owner`)
  else if (coOwners.length > 1) built.push(`${coOwners.join(' and ')} as your co-owners`)
  if (filled(row.specialties)) built.push('your services')
  if (filled(row.philosophy) || filled(row.chiropractic_school) || filled(row.post_doctoral_training)) built.push('your story and training')
  if (filled(row.hours)) built.push('your hours')
  if (filled(row.insurance_networks) || filled(row.accepted_payment)) built.push(filled(row.insurance_networks) ? 'your insurance' : 'the payment methods you accept')
  if (filled(row.faq)) built.push('your FAQ')
  if (Array.isArray(row.gallery_images) && row.gallery_images.length) built.push('office photos')
  if (filled(row.instagram_url)) built.push('your Instagram')

  const checks: string[] = []
  const price = priceLabel(text(row.first_visit_price))
  if (price) checks.push(`I listed ${price} as the first visit price, so let me know if that has changed.`)
  else checks.push('I did not list a first visit price because I could not find one on your site. Reply with it and I will add it.')
  const hours = text(row.hours)
  if (hours && /appointment/i.test(hours)) checks.push('The hours show by appointment, since that is what your site says.')
  else if (!hours) checks.push('I could not find regular office hours, so reply with them and I will add them.')
  if (!filled(row.instagram_url)) checks.push('I left Instagram off the listing because I could not confirm your handle. Send it over and I will add it.')
  if (!filled(row.photo_url) && !teamPhotos) checks.push('I do not have a photo of you yet. Reply with one and I will add it.')

  return {
    coOwners,
    fromWebsite: filled(row.website_url),
    built,
    checks: checks.slice(0, 3),
  }
}

/** "a, b and c" */
export function plainList(items: string[]): string {
  if (items.length <= 1) return items[0] || ''
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}
