/**
 * NeuroChiro TV promo, spotlight and change requests. Pure: safe for client, server and node tests.
 *
 * The rules here are the launch defaults recommended to Dr. Ray on Dec 2, 2026. Change the constants,
 * not the logic, if he picks different limits.
 */

import { TV_CHANGES_DEADLINE_DAY } from './plans.ts'
import type { TvTier } from './plans.ts'

export { TV_CHANGES_DEADLINE_DAY }

export type TvRequestKind = 'promo' | 'spotlight' | 'change'
export type TvRequestStatus = 'submitted' | 'approved' | 'needs_changes' | 'live' | 'expired' | 'declined'

export const TV_REQUEST_KINDS: TvRequestKind[] = ['promo', 'spotlight', 'change']
export const TV_REQUEST_STATUSES: TvRequestStatus[] = ['submitted', 'approved', 'needs_changes', 'live', 'expired', 'declined']

export const KIND_LABEL: Record<TvRequestKind, string> = {
  promo: 'Promo or event slide (with an end date)',
  spotlight: 'Monthly spotlight update',
  change: 'Change to my slides (logo, colors, services)',
}

/** Requests included each month, per plan. Anything over this is flagged for Dr. Ray to price or decline. */
export const TV_INCLUDED_PER_MONTH: Record<TvTier, number> = { custom: 1, branded: 0 }
/** Promo slides an office can have on screen at the same time. */
export const TV_MAX_ACTIVE_PROMOS = 2
/** Longest a promo can stay on screen. Keeps stale promos off the loop. */
export const TV_PROMO_MAX_DAYS = 60
/** Business days we need to build and approve a dated promo. */
export const TV_PROMO_LEAD_BUSINESS_DAYS = 5

const BANNED: Array<[RegExp, string]> = [
  [/\bcure[sd]?\b|\bcuring\b/i, 'no cure claims'],
  [/\bheal(s|ed|ing)?\b/i, 'no healing claims'],
  [/\btreat(s|ed|ing|ment|ments)?\b/i, 'say "care" instead of treat or treatment'],
  [/\bguarantee/i, 'no guarantees'],
  [/\bmedication|\bmeds\b|\bdrugs?\b/i, 'no medication talk'],
  [/perfect storm/i, 'no "Perfect Storm"'],
  [/[\u2014\u2013]/, 'no em or en dashes'],
]

/** Plain-language problems with one piece of slide copy. Empty means it passes the house rules. */
export function copyProblems(text: string | null | undefined): string[] {
  const t = text || ''
  const out: string[] = []
  for (const [re, why] of BANNED) if (re.test(t) && !out.includes(why)) out.push(why)
  return out
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10)
}
function parseDay(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const d = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : d
}
function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86400000)
}
export function addBusinessDays(d: Date, n: number): Date {
  let out = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  let left = n
  while (left > 0) {
    out = addDays(out, 1)
    const wd = out.getUTCDay()
    if (wd !== 0 && wd !== 6) left -= 1
  }
  return out
}

/** The 1st a spotlight or change request goes live on: next month's 1st if sent by the 20th, else the month after. */
export function nextCycleStart(submitted: Date, deadlineDay = TV_CHANGES_DEADLINE_DAY): Date {
  const y = submitted.getUTCFullYear()
  const m = submitted.getUTCMonth()
  const skip = submitted.getUTCDate() > deadlineDay ? 2 : 1
  return new Date(Date.UTC(y, m + skip, 1))
}

export function cycleMonth(d: Date): string {
  return ymd(d).slice(0, 7)
}

export type TvRequestInput = {
  kind: string
  title: string
  whenText?: string | null
  whereText?: string | null
  details?: string | null
  cta?: string | null
  startDate?: string | null
  endDate?: string | null
}

export type TvRequestPlan = {
  kind: TvRequestKind
  goLiveDate: string
  cycleMonth: string
  startDate: string | null
  endDate: string | null
}

/**
 * Checks a request against the house rules and works out when it can go live.
 * `submitted` is the moment it was sent (UTC date is fine; the office sees whole days).
 */
export function planRequest(input: TvRequestInput, submitted: Date): { ok: true; plan: TvRequestPlan } | { ok: false; error: string } {
  if (!TV_REQUEST_KINDS.includes(input.kind as TvRequestKind)) return { ok: false, error: 'Pick what kind of request this is.' }
  const kind = input.kind as TvRequestKind
  if (!input.title.trim()) return { ok: false, error: 'Give it a short title, like "New Patient Week".' }
  const problems = copyProblems([input.title, input.whenText, input.whereText, input.details, input.cta].filter(Boolean).join(' '))
  if (problems.length) return { ok: false, error: `Please reword this so it can play in a waiting room: ${problems.join('; ')}.` }

  const today = new Date(Date.UTC(submitted.getUTCFullYear(), submitted.getUTCMonth(), submitted.getUTCDate()))
  if (kind !== 'promo') {
    const start = nextCycleStart(today)
    return { ok: true, plan: { kind, goLiveDate: ymd(start), cycleMonth: cycleMonth(start), startDate: null, endDate: null } }
  }

  const start = parseDay(input.startDate) || today
  const end = parseDay(input.endDate)
  if (!end) return { ok: false, error: 'Promos need an end date so they come off the screen on time.' }
  if (end < start) return { ok: false, error: 'The end date is before the start date.' }
  if (end < today) return { ok: false, error: 'That end date has already passed.' }
  const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1
  if (days > TV_PROMO_MAX_DAYS) return { ok: false, error: `Promos can run up to ${TV_PROMO_MAX_DAYS} days. Send a new request to extend it.` }
  const earliest = addBusinessDays(today, TV_PROMO_LEAD_BUSINESS_DAYS)
  const goLive = start > earliest ? start : earliest
  if (goLive > end) {
    return { ok: false, error: `We need ${TV_PROMO_LEAD_BUSINESS_DAYS} business days to build a promo. The earliest it can start is ${ymd(earliest)}.` }
  }
  return { ok: true, plan: { kind, goLiveDate: ymd(goLive), cycleMonth: cycleMonth(goLive), startDate: ymd(start), endDate: ymd(end) } }
}

/** Whether a new request is covered by the plan, given how many the office already sent for the same month. */
export function isIncluded(tier: TvTier, alreadyThisCycle: number): boolean {
  return alreadyThisCycle < TV_INCLUDED_PER_MONTH[tier]
}
