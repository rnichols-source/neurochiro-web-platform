export type FieldNote = { field: string; reason: string }

/** What one profile build filled, skipped and handed to a person. */
export type ProfileReport = {
  filled: string[]
  skipped: FieldNote[]
  needsPerson: string[]
  website: { url: string; source: string } | null
}

export function emptyReport(): ProfileReport {
  return { filled: [], skipped: [], needsPerson: [], website: null }
}

export function noteFilled(report: ProfileReport, ...fields: string[]): void {
  for (const field of fields) if (!report.filled.includes(field)) report.filled.push(field)
}

export function noteSkipped(report: ProfileReport, field: string, reason: string): void {
  if (report.skipped.some((item) => item.field === field)) return
  report.skipped.push({ field, reason })
}

export function noteNeedsPerson(report: ProfileReport, line: string): void {
  if (!report.needsPerson.includes(line)) report.needsPerson.push(line)
}

const LABELS: Record<string, string> = {
  clinic_name: 'practice name',
  photo_url: 'photo',
  banner_url: 'banner',
  booking_url: 'booking link',
  website_url: 'website',
  instagram_url: 'Instagram',
  facebook_url: 'Facebook',
  tiktok_url: 'TikTok',
  first_visit_info: 'first visit info',
  first_visit_price: 'first visit price',
  accepted_payment: 'payment methods',
  insurance_networks: 'insurance networks',
  payment_model: 'payment model',
  files_insurance: 'files insurance',
  payment_plans: 'payment plans',
  has_evening_hours: 'evening hours',
  has_weekend_hours: 'weekend hours',
  zip_code: 'zip code',
  short_intro: 'short intro',
  chiropractic_school: 'school',
  graduation_year: 'graduation year',
  years_in_practice: 'years in practice',
  post_doctoral_training: 'training',
  parking_info: 'parking info',
  accepts_walkins: 'walk-ins',
  free_consultation: 'free consultation',
  seo_keywords: 'search keywords',
  co_owners: 'co-owners',
  listing_format: 'listing format',
  last_name: 'last name',
  profile_built_at: 'build time',
  needs_ai_enrich: 'write-up flag',
  gallery_images: 'gallery photos',
  conditions_treated: 'conditions treated',
}

export function fieldLabel(field: string): string {
  return LABELS[field] || field.replace(/_/g, ' ')
}

/** Plain lines for the "is live" email and the run log. No dashes. */
export function reportLines(report: ProfileReport): string[] {
  const lines: string[] = []
  if (report.website) lines.push(`Website found by ${report.website.source}: ${report.website.url}.`)
  const filled = [...new Set(report.filled.map(fieldLabel))]
  lines.push(filled.length ? `Profile filled: ${filled.join(', ')}.` : 'Profile filled: nothing new.')
  if (report.skipped.length) {
    lines.push(`Profile skipped: ${report.skipped.map((item) => `${fieldLabel(item.field)} (${item.reason})`).join('; ')}.`)
  }
  if (report.needsPerson.length) lines.push(`Needs a person: ${report.needsPerson.join('; ')}.`)
  return lines
}
