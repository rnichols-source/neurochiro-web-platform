import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import type { Query } from './db.ts'
import { emptyFacts, planFacts, type SiteFacts } from './facts.ts'
import { planFlags, planIdentity, planPortalProfile } from './finalize.ts'
import { isBlank } from './fill.ts'
import { fetchImage } from './fetch-site.ts'
import { isRealPhoto } from './photo-quality.ts'
import { imageSize, isBannerShape, rankBannerCandidates, readSiteImages, type SiteImage } from './images.ts'
import { noteFilled, noteNeedsPerson, noteSkipped, type ProfileReport } from './report.ts'
import { planCoOwners } from './team.ts'
import type { ExtractedProfile, PageDocument } from './types.ts'
import { writeDoctorSoft } from './write-doctor.ts'

type Admin = { from: (table: string) => Query }

const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }

/** Columns worth explaining when they are still blank at the end of a build. */
const EXPECTED: [string, string][] = [
  ['photo_url', 'no headshot found on the site'],
  ['hours', 'no office hours found on the site'],
  ['booking_url', 'no booking link found on the site'],
  ['address', 'no street address found on the site'],
  ['phone', 'no office phone found on the site'],
  ['bio', 'no write-up could be built'],
  ['instagram_url', 'no Instagram link found on the site'],
  ['first_visit_info', 'no first visit page found on the site'],
  ['faq', 'no FAQ found on the site'],
  ['gallery_images', 'no gallery photos found on the site'],
]

const NEEDS_PERSON: Record<string, string> = {
  photo: 'a photo of the doctor',
  hours: 'office hours',
  address: 'the street address',
  phone: 'an office phone',
  bio: 'a bio',
  map: 'a map pin',
  clinic: 'the practice name',
  specialties: 'techniques',
}

function squarespaceFull(url: string): string[] {
  if (/squarespace-cdn\.com/i.test(url) && !/[?&]format=/i.test(url)) {
    return [`${url}${url.includes('?') ? '&' : '?'}format=2500w`, url]
  }
  return [url]
}

async function storeBanner(admin: ReturnType<typeof createAdminClient>, doctorId: string, bytes: Uint8Array, contentType: string): Promise<string | null> {
  const path = `${doctorId}/banner.${EXTENSIONS[contentType] || 'jpg'}`
  const uploaded = await admin.storage.from('clinic-photos').upload(path, Buffer.from(bytes), { contentType, upsert: true, cacheControl: '3600' })
  if (uploaded.error) return null
  return admin.storage.from('clinic-photos').getPublicUrl(path).data?.publicUrl || null
}

/** First wide, large photo from the practice's own pages. Skips the headshot and anything shaped like a portrait or logo. */
async function pickBanner(doctorId: string, candidates: string[], skip: string[], deadline: number): Promise<string | null> {
  const admin = createAdminClient()
  const seen = new Set(skip)
  let tried = 0
  for (const candidate of candidates) {
    if (tried >= 8 || Date.now() > deadline) break
    for (const url of squarespaceFull(candidate)) {
      if (seen.has(url)) continue
      seen.add(url)
      tried += 1
      try {
        const image = await fetchImage(url)
        if (!image || !isBannerShape(imageSize(image.bytes))) continue
        // A marble or wood texture, a colour block or a pattern fits the shape but is not a photo of the practice.
        if (!(await isRealPhoto(image.bytes))) continue
        const stored = await storeBanner(admin, doctorId, image.bytes, image.contentType)
        if (stored) return stored
      } catch {
        continue
      }
      break
    }
  }
  return null
}

/**
 * Everything the researched build leaves for a person to do by hand, done here:
 * identity tidy-up, the extra profile columns, a banner, co-owners, the finish
 * flags, and the portal login profile. Each part is separate and fail soft.
 */
export async function finishProfile(input: {
  admin: Admin
  doctorId: string
  extracted: ExtractedProfile | null
  pages: PageDocument[]
  facts: Promise<SiteFacts> | null
  firstBuild: boolean
  report: ProfileReport
  deadline: number
}): Promise<void> {
  const { admin, doctorId, report } = input
  const dossier = input.extracted?.dossier || ''
  const row = async () => ((await admin.from('doctors').select('*').eq('id', doctorId).maybeSingle()).data || {}) as Record<string, unknown>

  let facts = emptyFacts()
  try {
    if (input.facts) facts = await input.facts
  } catch {
    facts = emptyFacts()
  }
  const images: SiteImage[] = readSiteImages(input.pages)

  let current = await row()
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

  // 1. Identity tidy-up and the extra columns, planned from the row as it stands.
  const patch: Record<string, unknown> = {}
  try {
    Object.assign(patch, planIdentity({ current, dossier, firstBuild: input.firstBuild, report }))
  } catch {
    noteSkipped(report, 'identity', 'name and address tidy-up hit an error and was skipped')
  }
  try {
    const specialties = Array.isArray(current.specialties) ? current.specialties.filter((item): item is string => typeof item === 'string') : []
    Object.assign(patch, planFacts(current, facts, {
      dossier,
      city: text(current.city) || text(input.extracted?.city),
      state: text(patch.state) || text(current.state),
      specialties,
      clinicName: text(current.clinic_name),
      country: text(current.country) || 'US',
      now: new Date(),
    }, report))
  } catch {
    noteSkipped(report, 'profile facts', 'the extra facts step hit an error and was skipped')
  }

  // 2. Banner.
  if (isBlank(current.banner_url)) {
    try {
      const skip = [text(current.photo_url), input.extracted?.headshotUrl || ''].filter(Boolean)
      const banner = await pickBanner(doctorId, rankBannerCandidates(images, input.extracted?.galleryUrls || []), skip, input.deadline)
      if (banner) {
        patch.banner_url = banner
        noteFilled(report, 'banner_url')
      } else {
        noteSkipped(report, 'banner_url', 'no usable wide photo of the practice found on the site, so the default banner stays')
      }
    } catch {
      noteSkipped(report, 'banner_url', 'this field hit an error and was left alone')
    }
  }

  // 3. Co-owners and listing format.
  try {
    Object.assign(patch, planCoOwners({
      current: { ...current, ...patch },
      team: facts.team,
      images,
      pages: input.pages,
      holderPhoto: text(current.photo_url),
      dossier,
      report,
    }))
  } catch {
    noteSkipped(report, 'co_owners', 'this field hit an error and was left alone')
  }

  await writeDoctorSoft(admin, doctorId, patch, report)

  // 4. Explain what is still blank, then recompute the finish flags from the saved row.
  current = await row()
  for (const [field, reason] of EXPECTED) {
    if (isBlank(current[field])) noteSkipped(report, field, reason)
  }
  try {
    const flags = planFlags(current)
    await writeDoctorSoft(admin, doctorId, flags, report)
    const missing = Array.isArray(flags.profile_missing) ? (flags.profile_missing as string[]) : []
    for (const key of missing) {
      if (NEEDS_PERSON[key]) noteNeedsPerson(report, NEEDS_PERSON[key])
    }
  } catch {
    noteSkipped(report, 'profile_missing', 'the finish flags could not be recomputed')
  }

  // 5. Portal login profile mirrors the listing.
  try {
    const userId = text(current.user_id)
    if (userId) {
      const profile = await admin.from('profiles').select('avatar_url, practice_name, practice_city, practice_state, website, chiropractic_school, years_in_practice').eq('id', userId).maybeSingle()
      if (!profile.error && profile.data) {
        const next = planPortalProfile(profile.data as Record<string, unknown>, current)
        if (Object.keys(next).length) {
          const saved = await admin.from('profiles').update(next).eq('id', userId)
          if (saved.error) noteSkipped(report, 'portal profile', 'the portal profile could not be updated')
          else noteFilled(report, 'portal profile')
        }
      }
    }
  } catch {
    noteSkipped(report, 'portal profile', 'the portal profile could not be updated')
  }
}
