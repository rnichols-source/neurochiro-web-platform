/**
 * NeuroChiro TV promo inside the member portal. Pure: safe in client code, server code and node tests.
 *
 * Turn the promo off by setting TV_PORTAL_PROMO_ENABLED to false, or by setting the env var
 * NEXT_PUBLIC_TV_PORTAL_PROMO to the string off (Vercel, then redeploy). Change the wording in this file.
 * Prices and dates come from the TV config. Nothing here is typed in as a dollar amount or a launch date.
 */
import { isDoctorMember } from '../jobs/posting-pure.ts'
import { TV_FOUNDING_CAP, TV_FOUNDING_CLOSES_AT, TV_LAUNCH_LABEL, type FoundingState } from './founding.ts'
import { DEFAULT_TV_BILLING, dollars, TIER_LABEL, TV_PRICES } from './plans.ts'
import { isPrepayPeriod, TV_PLAN_START_LABEL } from './prepay.ts'

export const TV_PORTAL_PROMO_ENABLED = true
export const TV_PORTAL_PROMO_CAMPAIGN = 'tv-2027-01'
export const TV_PORTAL_BANNER_REAPPEAR_DAYS = 7
export const TV_PORTAL_PROMO_HREF = '/tv#pricing'
export const TV_PORTAL_PROMO_TOOL = 'tv_promo'

export const TV_PORTAL_PROMO_REGION_LABEL = 'NeuroChiro TV'
export const TV_PORTAL_PROMO_DISMISS_LABEL = 'Dismiss NeuroChiro TV banner'

export type TvPromoRecord = {
  campaign: string
  modalSeenAt: string | null
  bannerDismissedAt: string | null
}

export type TvPromoCopy = {
  banner: string
  bannerCta: string
  modalTitle: string
  bullets: readonly [string, string, string]
  priceLine: string
  launchLine: string
  modalCta: string
  modalLater: string
  regionLabel: string
  dismissLabel: string
}

const DAY_MS = 24 * 60 * 60 * 1000
const OWNS_TV = new Set(['active', 'past_due', 'pending'])

/** True unless the code flag is off or NEXT_PUBLIC_TV_PORTAL_PROMO is the string off. */
export function isTvPortalPromoEnabled(flag: string | undefined = process.env.NEXT_PUBLIC_TV_PORTAL_PROMO): boolean {
  if (!TV_PORTAL_PROMO_ENABLED) return false
  return flag !== 'off'
}

/** An office has TV when any row is active, past due, or a checkout still pending. Canceled and incomplete do not count. */
export function officeHasTv(rows: readonly { status: string }[]): boolean {
  return rows.some((row) => OWNS_TV.has(row.status))
}

export function readPromoRecord(data: unknown): TvPromoRecord | null {
  if (!data || typeof data !== 'object') return null
  const row = data as Record<string, unknown>
  const campaign = typeof row.campaign === 'string' ? row.campaign : ''
  if (!campaign) return null
  return {
    campaign,
    modalSeenAt: typeof row.modalSeenAt === 'string' && row.modalSeenAt ? row.modalSeenAt : null,
    bannerDismissedAt: typeof row.bannerDismissedAt === 'string' && row.bannerDismissedAt ? row.bannerDismissedAt : null,
  }
}

function sameCampaign(record: TvPromoRecord | null): record is TvPromoRecord {
  return Boolean(record && record.campaign === TV_PORTAL_PROMO_CAMPAIGN)
}

/** Banner stays hidden for TV_PORTAL_BANNER_REAPPEAR_DAYS after dismiss, then comes back. A new campaign shows it again. */
export function showBanner(record: TvPromoRecord | null, now: Date = new Date()): boolean {
  if (!sameCampaign(record) || !record.bannerDismissedAt) return true
  const at = Date.parse(record.bannerDismissedAt)
  if (!Number.isFinite(at)) return true
  return now.getTime() - at >= TV_PORTAL_BANNER_REAPPEAR_DAYS * DAY_MS
}

/** The pop-up shows once per member for this campaign. */
export function showModal(record: TvPromoRecord | null): boolean {
  if (!sameCampaign(record)) return true
  return !record.modalSeenAt
}

export function withModalSeen(record: TvPromoRecord | null, now: Date): TvPromoRecord {
  return {
    campaign: TV_PORTAL_PROMO_CAMPAIGN,
    modalSeenAt: now.toISOString(),
    bannerDismissedAt: sameCampaign(record) ? record.bannerDismissedAt : null,
  }
}

export function withBannerDismissed(record: TvPromoRecord | null, now: Date): TvPromoRecord {
  return {
    campaign: TV_PORTAL_PROMO_CAMPAIGN,
    modalSeenAt: sameCampaign(record) ? record.modalSeenAt : null,
    bannerDismissedAt: now.toISOString(),
  }
}

/** Date-only check used when the live founding count cannot be read. Does not look at how many spots are left. */
export function foundingOpenByDate(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(TV_FOUNDING_CLOSES_AT)
}

/** Live founding state when we have one. Unknown falls back to the close date. Never exposes a spots-left number. */
export function foundingOpenForPromo(state: Pick<FoundingState, 'open' | 'reason'>, now: Date = new Date()): boolean {
  if (state.reason === 'unknown') return foundingOpenByDate(now)
  return state.open
}

/**
 * Approved, paid members only. Staff logins have no doctor row, so they fail hasDoctor.
 * `tier` and `status` are the derived membership (growth is already stored as pro).
 * hasTv null means the lookup failed: hide the promo.
 */
export function memberMaySeeTvPromo(input: {
  enabled: boolean
  hasDoctor: boolean
  approved: boolean
  applicationGate: string | null
  tier: string
  status: string
  hasTv: boolean | null
}): boolean {
  if (!input.enabled || !input.hasDoctor || !input.approved) return false
  if (input.applicationGate) return false
  if (!isDoctorMember(input.tier, input.status)) return false
  return input.hasTv === false
}

/** The pop-up waits for a normal portal page. It stays off the onboarding videos and off any application wall. */
export function tvPromoModalAllowed(pathname: string, gateUp: boolean): boolean {
  if (gateUp) return false
  const path = (pathname || '/').split('?')[0].replace(/\/$/, '') || '/'
  return path !== '/doctor/welcome-videos'
}

function sharedAnnualTimes(pairs: Array<[number, number]>): number | null {
  const times = pairs.map(([monthly, annual]) => annual / monthly)
  if (times.some((value) => !Number.isInteger(value))) return null
  if (new Set(times).size !== 1) return null
  return times[0]
}

function annualSentence(basicAnnual: number, customAnnual: number, times: number | null): string {
  const amounts = `${dollars(basicAnnual)} or ${dollars(customAnnual)} a year`
  if (DEFAULT_TV_BILLING === 'annual' && times) {
    return `Annual is the default and costs ${times} times the monthly price (${amounts}).`
  }
  if (DEFAULT_TV_BILLING === 'annual') return `Annual is the default (${amounts}).`
  return `Annual is ${amounts}.`
}

/** Banner and pop-up wording. foundingOpen false drops the first-50 line and uses the regular member prices. */
export function tvPromoCopy(foundingOpen: boolean, now: Date = new Date()): TvPromoCopy {
  const rate = foundingOpen ? 'founding' : 'member'
  const basic = TV_PRICES.monthly[rate].branded
  const custom = TV_PRICES.monthly[rate].custom
  const basicAnnual = TV_PRICES.annual[rate].branded
  const customAnnual = TV_PRICES.annual[rate].custom
  const setupBasic = TV_PRICES.oneTime.branded.member
  const setupCustom = TV_PRICES.oneTime.custom.member
  const times = sharedAnnualTimes([[basic, basicAnnual], [custom, customAnnual]])
  const prepay = isPrepayPeriod(now)
  const from = `${dollars(basic)}/mo`
  const when = prepay ? `starts ${TV_LAUNCH_LABEL}` : `launched ${TV_LAUNCH_LABEL}`
  const offer = foundingOpen
    ? `Founding price for the first ${TV_FOUNDING_CAP} offices, from ${from}.`
    : `Member price from ${from}.`
  const priceLead = foundingOpen
    ? `Founding price for the first ${TV_FOUNDING_CAP} offices: ${TIER_LABEL.branded} ${dollars(basic)}/mo or ${TIER_LABEL.custom} ${dollars(custom)}/mo for members.`
    : `Member price: ${TIER_LABEL.branded} ${dollars(basic)}/mo or ${TIER_LABEL.custom} ${dollars(custom)}/mo.`
  const setup = `Setup is ${dollars(setupBasic)} for ${TIER_LABEL.branded} and ${dollars(setupCustom)} for ${TIER_LABEL.custom}. Each extra TV has an additional ${dollars(TV_PRICES.extraScreenSetup)} one-time setup fee.`
  return {
    banner: `NeuroChiro TV ${when}. ${offer}`,
    bannerCta: 'See NeuroChiro TV',
    modalTitle: 'NeuroChiro TV is coming to your waiting room',
    bullets: [
      'A new few-minute episode every day, hosted by Neuro, our cartoon nervous system, teaching patients how the nervous system and chiropractic work.',
      "Recipes, stretches and a kids' corner that keep your waiting room watching.",
      'QR codes that send patients to your profile on neurochiro.co.',
    ],
    priceLine: `${priceLead} ${annualSentence(basicAnnual, customAnnual, times)} ${setup}`,
    launchLine: prepay
      ? `Launches ${TV_PLAN_START_LABEL}. Reserve now and your plan starts then.`
      : `Live since ${TV_PLAN_START_LABEL}.`,
    modalCta: 'See plans and reserve',
    modalLater: 'Maybe later',
    regionLabel: TV_PORTAL_PROMO_REGION_LABEL,
    dismissLabel: TV_PORTAL_PROMO_DISMISS_LABEL,
  }
}

export function tvPromoCopyText(copy: TvPromoCopy): string {
  return [copy.banner, copy.bannerCta, copy.modalTitle, ...copy.bullets, copy.priceLine, copy.launchLine, copy.modalCta, copy.modalLater, copy.regionLabel, copy.dismissLabel].join('\n')
}

/** Plain props the server gate passes into the client banner and pop-up. */
export type TvPromoView = {
  copy: TvPromoCopy
  href: string
  showBanner: boolean
  showModal: boolean
  blockModal: boolean
  record: TvPromoRecord | null
}
