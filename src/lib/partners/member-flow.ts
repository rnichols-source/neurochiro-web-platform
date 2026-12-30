/** Shared labels and helpers for the doctor, partner, and admin partner flow. */

export const PARTNER_EVENT_KINDS = ['weekly_adjustment', 'demo', 'lecture'] as const
export type PartnerEventKind = (typeof PARTNER_EVENT_KINDS)[number]

export const PARTNER_DELIVERABLE_KINDS = [
  'email_feature',
  'social_post',
  'weekly_adjustment',
  'demo',
  'report',
  'lecture',
] as const
export type PartnerDeliverableKind = (typeof PARTNER_DELIVERABLE_KINDS)[number]

export const PARTNER_PLAN_STATUSES = ['trial', 'active', 'paused', 'ended'] as const
export type PartnerPlanStatus = (typeof PARTNER_PLAN_STATUSES)[number]

export const MONTHLY_EMAIL_TEST_TO = 'drray@neurochirodirectory.com'
export const MONTHLY_EMAIL_SEND_LOCKED = true

export function isPartnerEventKind(value: string): value is PartnerEventKind {
  return (PARTNER_EVENT_KINDS as readonly string[]).includes(value)
}

export function isPartnerDeliverableKind(value: string): value is PartnerDeliverableKind {
  return (PARTNER_DELIVERABLE_KINDS as readonly string[]).includes(value)
}

export function partnerEventKindLabel(kind: string): string {
  if (kind === 'weekly_adjustment') return 'The Weekly Adjustment'
  if (kind === 'lecture') return 'Live lecture'
  return 'Live demo'
}

export function partnerDeliverableLabel(kind: string): string {
  if (kind === 'email_feature') return 'Monthly email feature'
  if (kind === 'social_post') return 'Social post or story'
  if (kind === 'weekly_adjustment') return 'Weekly Adjustment guest spot'
  if (kind === 'demo') return 'Live Zoom demo'
  if (kind === 'report') return 'Quarterly results report'
  if (kind === 'lecture') return 'Live lecture or co-branded training'
  return 'Partner deliverable'
}

export function partnerPlanLabel(plan: string | null | undefined, status: string | null | undefined): string {
  const cadence = plan === 'annual' ? 'Annual' : plan === 'monthly' ? 'Monthly' : 'Plan not set'
  const state =
    status === 'trial' ? '6-month minimum' :
    status === 'active' ? 'active' :
    status === 'paused' ? 'paused' :
    status === 'ended' ? 'ended' :
    'status not set'
  return `${cadence} · ${state}`
}

export function trackingPath(slug: string): string {
  return `/go/partner/${encodeURIComponent(slug)}`
}

export function trackingUrl(slug: string): string {
  return `https://www.neurochiro.co${trackingPath(slug)}`
}

export function missingRelation(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false
  const code = error.code || ''
  if (code === '42P01' || code === 'PGRST205' || code === 'PGRST204' || code === '42703') return true
  return /does not exist|schema cache/i.test(error.message || '')
}

export function cleanHttpUrl(value: string | null | undefined): string | null {
  const raw = String(value || '').trim()
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return url.toString()
  } catch {
    return null
  }
}

export function slugifyPartnerName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export type PartnerCard = {
  id: string
  slug: string
  name: string
  shortDescription: string | null
  category: string | null
  logoUrl: string | null
  perkTitle: string | null
  perkId: string | null
}

export type PartnerEventView = {
  id: string
  vendorId: string | null
  vendorName: string | null
  vendorSlug: string | null
  kind: PartnerEventKind
  title: string
  description: string | null
  startsAt: string | null
  joinUrl: string | null
  replayUrl: string | null
  assetUrl: string | null
  published: boolean
}

export type PartnerDeliverableView = {
  id: string
  kind: PartnerDeliverableKind
  periodLabel: string
  scheduledFor: string | null
  status: string
  notes: string | null
}

export function splitEvents(events: PartnerEventView[], now = new Date()): {
  upcoming: PartnerEventView[]
  replays: PartnerEventView[]
} {
  const upcoming: PartnerEventView[] = []
  const replays: PartnerEventView[] = []
  for (const event of events) {
    const start = event.startsAt ? new Date(event.startsAt) : null
    const hasReplay = Boolean(event.replayUrl || event.assetUrl)
    if (hasReplay && (!start || start.getTime() < now.getTime())) {
      replays.push(event)
      continue
    }
    if (!start || start.getTime() >= now.getTime() - 2 * 60 * 60 * 1000) {
      upcoming.push(event)
    } else if (hasReplay) {
      replays.push(event)
    }
  }
  upcoming.sort((a, b) => String(a.startsAt || '').localeCompare(String(b.startsAt || '')))
  replays.sort((a, b) => String(b.startsAt || '').localeCompare(String(a.startsAt || '')))
  return { upcoming, replays }
}
