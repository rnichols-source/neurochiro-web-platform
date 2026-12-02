import { cleanCopy, cleanLine } from './claims.ts'
import type { SiteTeamMember } from './facts.ts'
import { isGrounded } from './facts.ts'
import { isBlank } from './fill.ts'
import { stripCredentials } from './identity.ts'
import { photoForPerson, type SiteImage } from './images.ts'
import { noteFilled, noteNeedsPerson, noteSkipped, type ProfileReport } from './report.ts'
import type { PageDocument } from './types.ts'

export type CoOwnerEntry = {
  name: string
  role: string
  credentials: string
  photo_url: string
  bio: string
}

function surnameOf(name: string): string {
  return stripCredentials(name).replace(/^(?:Dr|Doctor)\.?\s+/i, '').trim().split(/\s+/).pop()?.toLowerCase() || ''
}

function displayName(name: string): string {
  const base = name.replace(/,.*$/, '').trim()
  return /^dr\.?\s/i.test(base) ? base.replace(/^dr\s/i, 'Dr. ') : `Dr. ${base}`
}

/**
 * Builds an equal-billing "practice" listing, but only when it is safe:
 * the pages name two or more owners, the account holder is one of them, and every
 * owner has a photo we can tie to them by name. Anything less leaves the listing
 * as it is and tells a person what is missing. A practice listing shows only the
 * owners' photos, so a missing photo would leave the listing with none.
 */
export function planCoOwners(input: {
  current: Record<string, unknown>
  team: SiteTeamMember[]
  images: SiteImage[]
  pages?: PageDocument[]
  holderPhoto: string
  dossier: string
  report: ProfileReport
}): Record<string, unknown> {
  const { current, report } = input
  const format = typeof current.listing_format === 'string' ? current.listing_format.trim() : ''
  if (!isBlank(current.co_owners)) return {}
  if (format && format !== 'lead') return {}
  if (isBlank(current.clinic_name)) {
    noteSkipped(report, 'co_owners', 'no practice name to title a practice listing')
    return {}
  }

  const owners = input.team
    .filter((member) => member.relationship === 'owner' && member.name.trim() && isGrounded(member.name, input.dossier))
  const associates = input.team.filter((member) => member.relationship === 'associate' && member.name.trim())
  if (associates.length) {
    noteNeedsPerson(report, `associate doctors named on the site (${associates.map((member) => displayName(member.name)).join(', ')}), decide whether to list them`)
  }
  if (owners.length < 2) {
    noteSkipped(report, 'co_owners', 'the pages do not name two or more owners')
    return {}
  }
  const holderSurname = surnameOf(`${current.last_name || ''}`)
  const holder = owners.find((member) => surnameOf(member.name) === holderSurname)
  if (!holder) {
    noteSkipped(report, 'co_owners', 'the account holder is not among the owners on the pages')
    return {}
  }
  const names = owners.map((member) => member.name)
  const entries: CoOwnerEntry[] = []
  const missingPhotos: string[] = []
  for (const member of owners) {
    const isHolder = member === holder
    const found = photoForPerson(input.images, member.name, names, input.pages || [])
    const photo = isHolder ? (input.holderPhoto || found) : found
    // Two owners cannot share one photo. The later one is treated as unmatched.
    if (!photo || entries.some((entry) => entry.photo_url === photo)) {
      missingPhotos.push(displayName(member.name))
      continue
    }
    const bio = cleanCopy(member.bio).text
    entries.push({
      name: displayName(member.name),
      role: cleanLine(member.role, 80) || 'Co-owner and Chiropractor',
      credentials: cleanLine(member.credentials, 40) || 'DC',
      photo_url: photo,
      bio: bio && isGrounded(bio, input.dossier) ? bio.slice(0, 1500) : '',
    })
  }
  if (missingPhotos.length) {
    noteSkipped(report, 'co_owners', `no photo matched by name for ${missingPhotos.join(', ')}`)
    noteNeedsPerson(report, `co-owner photos for ${missingPhotos.join(', ')}, then switch the listing to a practice listing`)
    return {}
  }
  noteFilled(report, 'co_owners')
  const patch: Record<string, unknown> = { co_owners: entries }
  if (!format || format === 'lead') {
    patch.listing_format = 'practice'
    noteFilled(report, 'listing_format')
  }
  return patch
}
