import { cleanCopy, cleanLine } from './claims.ts'
import { isBlank } from './fill.ts'
import { noteFilled, noteSkipped, type ProfileReport } from './report.ts'

export type SiteTeamMember = {
  name: string
  credentials: string
  role: string
  /** "owner" only when the pages say owner, co-owner, founder or partner. */
  relationship: 'owner' | 'associate' | 'staff' | 'unknown'
  bio: string
}

/** Facts a model read from the doctor's own pages. Every field is checked again before it is saved. */
export type SiteFacts = {
  schoolName: string
  graduationYear: number | null
  practicingSinceYear: number | null
  yearsInPractice: number | null
  postDoctoralTraining: string[]
  education: { degree: string; school: string }[]
  languages: string[]
  highlights: string[]
  amenities: string[]
  parkingInfo: string
  acceptsWalkins: boolean | null
  freeConsultation: boolean | null
  team: SiteTeamMember[]
}

export function emptyFacts(): SiteFacts {
  return {
    schoolName: '',
    graduationYear: null,
    practicingSinceYear: null,
    yearsInPractice: null,
    postDoctoralTraining: [],
    education: [],
    languages: [],
    highlights: [],
    amenities: [],
    parkingInfo: '',
    acceptsWalkins: null,
    freeConsultation: null,
    team: [],
  }
}

/** Share of a value's longer words that really appear in the source text. Guards against invented facts. */
export function groundedShare(value: string, source: string): number {
  const words = value.toLowerCase().match(/[a-z0-9]{4,}/g) || []
  if (!words.length) return 0
  const haystack = source.toLowerCase()
  return words.filter((word) => haystack.includes(word)).length / words.length
}

export function isGrounded(value: string, source: string): boolean {
  return groundedShare(value, source) >= 0.7
}

function unique(values: string[]): string[] {
  const seen = new Set<string>()
  return values.filter((value) => {
    const key = value.toLowerCase()
    if (!value || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export type FactsContext = {
  dossier: string
  city: string
  state: string
  specialties: string[]
  clinicName: string
  country: string
  now: Date
}

type Planner = (current: Record<string, unknown>, facts: SiteFacts, ctx: FactsContext, patch: Record<string, unknown>) => string | void

function groundedList(values: string[], ctx: FactsContext, max: number, width: number): string[] {
  return unique(values.map((value) => cleanLine(value, width)).filter((value) => value && isGrounded(value, ctx.dossier))).slice(0, max)
}

/** One planner per column. A planner returns a reason when it skips, nothing when it fills. */
const PLANNERS: Record<string, Planner> = {
  chiropractic_school(current, facts, ctx, patch) {
    if (!isBlank(current.chiropractic_school)) return 'already set'
    const school = cleanLine(facts.schoolName, 120)
    if (!school) return 'the pages do not name a school'
    if (!isGrounded(school, ctx.dossier)) return 'the school was not found in the page text'
    patch.chiropractic_school = school
  },
  graduation_year(current, facts, ctx, patch) {
    if (!isBlank(current.graduation_year)) return 'already set'
    const year = facts.graduationYear
    if (!year) return 'the pages do not give a graduation year'
    if (year < 1960 || year > ctx.now.getUTCFullYear()) return 'the year is out of range'
    if (!new RegExp(`(?:graduat|class of|earned|received|doctor of chiropractic)[^.]{0,80}\\b${year}\\b|\\b${year}\\b[^.]{0,40}graduat`, 'i').test(ctx.dossier)) {
      return 'the page text does not tie that year to graduation'
    }
    patch.graduation_year = year
  },
  years_in_practice(current, facts, ctx, patch) {
    if (!isBlank(current.years_in_practice)) return 'already set'
    const thisYear = ctx.now.getUTCFullYear()
    let years: number | null = null
    if (facts.practicingSinceYear && facts.practicingSinceYear >= 1960 && facts.practicingSinceYear <= thisYear) {
      const since = facts.practicingSinceYear
      if (new RegExp(`(?:practic\\w*|in practice|experience)[^.]{0,40}\\bsince\\b[^.]{0,12}\\b${since}\\b`, 'i').test(ctx.dossier)) {
        years = thisYear - since
      }
    }
    if (years == null && facts.yearsInPractice && facts.yearsInPractice >= 1 && facts.yearsInPractice <= 60) {
      const n = facts.yearsInPractice
      if (new RegExp(`\\b${n}\\+?\\s+years?[^.]{0,30}(?:practice|practicing|experience)|(?:in practice|practicing|experience)[^.]{0,25}\\b${n}\\+?\\s+years?`, 'i').test(ctx.dossier)) years = n
    }
    if (years == null || years < 1 || years > 60) return 'the pages do not state years in practice'
    patch.years_in_practice = years
  },
  post_doctoral_training(current, facts, ctx, patch) {
    if (!isBlank(current.post_doctoral_training)) return 'already set'
    const items = groundedList(facts.postDoctoralTraining, ctx, 10, 160)
    if (!items.length) return 'no training listed on the pages'
    patch.post_doctoral_training = items
  },
  education(current, facts, ctx, patch) {
    if (!isBlank(current.education)) return 'already set'
    const entries = facts.education
      .map((item) => ({ degree: cleanLine(item.degree, 120), school: cleanLine(item.school, 120) }))
      .filter((item) => item.degree && item.school && isGrounded(item.school, ctx.dossier))
      .slice(0, 6)
    if (!entries.length) return 'no degrees with a school on the pages'
    patch.education = entries
  },
  languages(current, facts, ctx, patch) {
    if (!isBlank(current.languages)) return 'already set'
    const listed = unique(facts.languages.map((value) => cleanLine(value, 40)).filter((value) => value && isGrounded(value, ctx.dossier)))
    if (listed.length) {
      patch.languages = listed.slice(0, 6)
      return
    }
    const english = (ctx.dossier.toLowerCase().match(/\b(?:the|and|our|your)\b/g) || []).length
    if (english >= 20) {
      patch.languages = ['English']
      return
    }
    return 'the pages do not say which languages are spoken'
  },
  highlights(current, facts, ctx, patch) {
    if (!isBlank(current.highlights)) return 'already set'
    const items = groundedList(facts.highlights, ctx, 8, 140)
    if (items.length < 3) return 'fewer than 3 grounded highlights'
    patch.highlights = items
  },
  amenities(current, facts, ctx, patch) {
    if (!isBlank(current.amenities)) return 'already set'
    const items = groundedList(facts.amenities, ctx, 10, 80)
    if (!items.length) return 'no amenities named on the pages'
    patch.amenities = items
  },
  parking_info(current, facts, ctx, patch) {
    if (!isBlank(current.parking_info)) return 'already set'
    const cleaned = cleanCopy(facts.parkingInfo)
    const text = cleaned.text.slice(0, 400)
    if (!text) return 'no parking details on the pages'
    if (!isGrounded(text, ctx.dossier)) return 'parking details were not found in the page text'
    patch.parking_info = text
  },
  accepts_walkins(current, facts, ctx, patch) {
    if (current.accepts_walkins === true) return 'already set'
    if (facts.acceptsWalkins !== true) return 'the pages do not say walk-ins are welcome'
    if (!/walk[- ]?ins?/i.test(ctx.dossier)) return 'walk-ins are not mentioned in the page text'
    patch.accepts_walkins = true
  },
  free_consultation(current, facts, ctx, patch) {
    if (current.free_consultation === true) return 'already set'
    if (facts.freeConsultation !== true) return 'the pages do not offer a free consultation'
    if (!/(?:free|complimentary|no[- ]cost)\s+(?:initial\s+|new patient\s+)?(?:consult|consultation|exam|evaluation)/i.test(ctx.dossier)) {
      return 'a free consultation is not stated in the page text'
    }
    patch.free_consultation = true
  },
  seo_keywords(current, _facts, ctx, patch) {
    if (!isBlank(current.seo_keywords)) return 'already set'
    const city = ctx.city.trim()
    if (!city) return 'no city to build keywords from'
    const state = ctx.state.trim()
    const words = [
      `${city} chiropractor`,
      `${city} chiropractic`,
      state ? `chiropractor ${city} ${state}` : '',
      `family chiropractor ${city}`,
      ...ctx.specialties.slice(0, 4).map((name) => `${name} ${city}`),
      ctx.clinicName ? ctx.clinicName : '',
    ]
    patch.seo_keywords = unique(words.map((word) => word.trim()).filter(Boolean)).join(', ').slice(0, 400)
  },
}

/**
 * Plans the extra columns from model-read facts. Each column is planned alone:
 * a thrown error or a failed check skips that column and nothing else.
 * Doctor-entered values are never replaced, because a planner only runs on a blank column.
 */
export function planFacts(
  current: Record<string, unknown>,
  facts: SiteFacts,
  ctx: FactsContext,
  report: ProfileReport,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {}
  for (const [field, planner] of Object.entries(PLANNERS)) {
    const before = Object.keys(patch).length
    try {
      const reason = planner(current, facts, ctx, patch)
      if (reason) {
        if (reason !== 'already set') noteSkipped(report, field, reason)
      } else if (Object.keys(patch).length > before) {
        noteFilled(report, field)
      }
    } catch {
      noteSkipped(report, field, 'this field hit an error and was left alone')
    }
  }
  return patch
}
