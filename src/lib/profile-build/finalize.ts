import { canTextNumber, needsProfileFinish, profileCompleteness } from '../go-live/plan.ts'
import { isBlank } from './fill.ts'
import { canonicalState, splitTrailingZip, stripCredentials, surnameFromMiddleName } from './identity.ts'
import { noteFilled, noteSkipped, type ProfileReport } from './report.ts'

/**
 * Tidies identity fields the checkout fills from card data: credentials stuck on
 * the last name, a zip code glued to the street, a spelled-out state.
 * These come from Stripe, not from the doctor, and each change keeps the same meaning.
 */
export function planIdentity(input: {
  current: Record<string, unknown>
  dossier: string
  /** True only on the very first build, before the listing has ever been built. */
  firstBuild: boolean
  report: ProfileReport
}): Record<string, unknown> {
  const { current, report } = input
  const patch: Record<string, unknown> = {}
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

  try {
    const last = text(current.last_name)
    let nextLast = stripCredentials(last)
    if (input.firstBuild) {
      const surname = surnameFromMiddleName(text(current.first_name), nextLast, input.dossier)
      if (surname) nextLast = surname
    }
    if (nextLast && nextLast !== last) {
      patch.last_name = nextLast
      noteFilled(report, 'last_name')
    }
  } catch {
    noteSkipped(report, 'last_name', 'this field hit an error and was left alone')
  }

  try {
    const address = text(current.address)
    if (address) {
      const split = splitTrailingZip(address)
      if (split.zip && split.street !== address) {
        patch.address = split.street
        if (isBlank(current.zip_code)) {
          patch.zip_code = split.zip
          noteFilled(report, 'zip_code')
        }
      }
    }
  } catch {
    noteSkipped(report, 'address', 'this field hit an error and was left alone')
  }

  try {
    const code = canonicalState(text(current.state), text(current.country) || 'US')
    if (code) patch.state = code
  } catch {
    noteSkipped(report, 'state', 'this field hit an error and was left alone')
  }
  return patch
}

/** Recomputes the "profile needs finishing" flags from the row as it stands after the build. */
export function planFlags(row: Record<string, unknown>): Record<string, unknown> {
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const list = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim())) : [])
  const alert = list(row.lead_alert_phones)[0] || ''
  const score = profileCompleteness({
    clinicName: text(row.clinic_name),
    bio: text(row.bio),
    photo: text(row.photo_url),
    specialties: list(row.specialties),
    hours: text(row.hours),
    phone: text(row.phone),
    address: text(row.address),
    city: text(row.city),
    bookingUrl: text(row.booking_url),
    latitude: Number.isFinite(Number(row.latitude)) && row.latitude != null ? Number(row.latitude) : null,
    longitude: Number.isFinite(Number(row.longitude)) && row.longitude != null ? Number(row.longitude) : null,
    textNumber: canTextNumber(alert || text(row.phone)),
  })
  const finish = needsProfileFinish(score.missing)
  const patch: Record<string, unknown> = {
    needs_profile_finish: finish,
    profile_missing: score.missing.map((field) => field.key),
  }
  // needs_review is also used for the duplicate-name hold. Only clear it when profile gaps were its reason.
  if (!finish && row.needs_review === true && isBlank(row.listing_exception) && isBlank(row.review_notes)) {
    patch.needs_review = false
  }
  return patch
}

/** Portal login profile columns that mirror the listing. Blank columns only. */
export function planPortalProfile(profile: Record<string, unknown>, doctor: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {}
  const set = (column: string, value: unknown) => {
    if (isBlank(profile[column]) && !isBlank(value)) patch[column] = value
  }
  set('avatar_url', doctor.photo_url)
  set('practice_name', doctor.clinic_name)
  set('practice_city', doctor.city)
  set('practice_state', doctor.state)
  set('website', doctor.website_url)
  set('chiropractic_school', doctor.chiropractic_school)
  set('years_in_practice', doctor.years_in_practice)
  return patch
}
