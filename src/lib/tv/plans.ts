import { TV_FOUNDING_CAP } from './founding.ts'
/**
 * NeuroChiro TV pricing and Stripe price ids. Pure: safe to import from client and server code and from node tests.
 *
 * Recurring prices approved by Dr. Ray on Dec 8, 2026 (replaces the Dec 5 card). Annual is 10x monthly (2 months free).
 * One-time setup and build fees approved by Dr. Ray on Dec 30, 2026. Founding and regular offices pay the same setup fees.
 * Annual dollar amounts live in TV_PRICES.annual and TV_PRICES.extraScreenAnnual (one config).
 * The founding price goes to the first 50 offices, members and non-members counted together. It is not tied to
 * being a NeuroChiro founding member.
 *   Founding, member:      Basic $29/mo or $290/yr + $249 setup,  Custom $99/mo or $990/yr + $349 build
 *   Founding, non-member:  Basic $49/mo or $490/yr + $299 setup, Custom $149/mo or $1,490/yr + $499 build
 *   Regular member:        Basic $39/mo or $390/yr + $249 setup,  Custom $129/mo or $1,290/yr + $349 build
 *   Regular non-member:    Basic $69/mo or $690/yr + $299 setup, Custom $199/mo or $1,990/yr + $499 build
 * Extra TVs: $19/mo or $190/yr, plus a $199 one-time setup fee for each extra TV. Setup and build fees are the
 * same one-time charge on monthly or annual. A one-screen order pays only the first-TV setup or build fee.
 * The tier key `branded` is the stored name for what the page calls Basic. It stays `branded` in the database,
 * in Stripe metadata and in price keys so older rows keep working.
 *
 * Price ids are live Stripe ids (not secrets). A key whose id is not recorded below is found in Stripe by its
 * lookup key (TV_LOOKUP_KEYS) at checkout time. Each one can also be overridden with an env var (priceEnvName).
 */

export type TvTier = 'branded' | 'custom'
export type TvBilling = 'monthly' | 'annual'
export type TvAudience = 'member' | 'nonmember'

export const TV_METADATA_TYPE = 'neurochiro_tv'
export const TV_MAX_SCREENS = 10
export const TV_CHANGES_DEADLINE_DAY = 20

/** Annual plans are on the page (10 months for the price of 12). */
export const ANNUAL_BILLING_OPEN = true

/** The plans open on Annual (Dr. Ray, Dec 8, 2026). Visitors can still switch to Monthly. */
export const DEFAULT_TV_BILLING: TvBilling = 'annual'

/** Days after joining NeuroChiro that a non-member can still move to the founding member price. */
export const TV_MEMBER_SWITCH_DAYS = 90

/** Whole-dollar prices shown on the page. */
export const TV_PRICES = {
  monthly: {
    /** First 50 offices, member rate. */
    founding: { branded: 29, custom: 99 },
    /** First 50 offices, non-member rate. */
    nonmemberFounding: { branded: 49, custom: 149 },
    member: { branded: 39, custom: 129 },
    nonmember: { branded: 69, custom: 199 },
  },
  /** One time, charged at checkout. Basic is a setup fee, Custom is a build fee. Founding offices pay the amount for their own audience (member or non-member). */
  oneTime: {
    branded: { member: 249, nonmember: 299 },
    custom: { member: 349, nonmember: 499 },
  },
  annual: {
    founding: { branded: 290, custom: 990 },
    nonmemberFounding: { branded: 490, custom: 1490 },
    member: { branded: 390, custom: 1290 },
    nonmember: { branded: 690, custom: 1990 },
  },
  /** Each extra TV in the same office. It ships with its own player box. */
  extraScreenMonthly: 19,
  extraScreenAnnual: 190,
  /** One-time setup fee for each extra TV. Same on monthly and annual, founding and regular. */
  extraScreenSetup: 199,
} as const

type PriceKey =
  | `plan_${TvTier}_member_${TvBilling}`
  | `plan_${TvTier}_founding_${TvBilling}`
  | `plan_${TvTier}_nonmember_${TvBilling}`
  | `plan_${TvTier}_nonmember_founding_${TvBilling}`
  | 'extra_monthly'
  | 'extra_annual'
  | `setup_${TvTier}_${TvAudience}`
  | 'setup_extra_screen'

/** Recorded live ids. Keys missing here are looked up by TV_LOOKUP_KEYS. */
const LIVE_PRICE_IDS: Partial<Record<PriceKey, string>> = {
  // Extra screens are unchanged ($19/mo, $190/yr), so the existing prices are reused.
  extra_monthly: 'price_1UiGaGQ4WJOENoxrlvAUbzgo',
  extra_annual: 'price_1UiGaJQ4WJOENoxrBfFWni0F',
  // Created Dec 8, 2026 at the new amounts (scripts/tv-create-stripe-prices.mjs lists the same lookup keys).
  // The older member prices ($49, $99, $490, $990) are NOT used any more.
  plan_branded_founding_monthly: 'price_1UkZDJQ4WJOENoxrgeqlIsQG',
  plan_custom_founding_monthly: 'price_1UkZDQQ4WJOENoxr13wZ5DNR',
  plan_branded_founding_annual: 'price_1UkZDQQ4WJOENoxr5lUYhjNP',
  plan_custom_founding_annual: 'price_1UkZDSQ4WJOENoxr0wPP0Fqy',
  // Created Dec 8, 2026 for non-members in the first 50 offices ($49, $149, $490, $1,490).
  plan_branded_nonmember_founding_monthly: 'price_1UkZkBQ4WJOENoxrEUbUwJC2',
  plan_custom_nonmember_founding_monthly: 'price_1UkZkGQ4WJOENoxrNaByJn2U',
  plan_branded_nonmember_founding_annual: 'price_1UkZkHQ4WJOENoxrkHMLx9ni',
  plan_custom_nonmember_founding_annual: 'price_1UkZkJQ4WJOENoxrZliYTjNZ',
  plan_branded_member_monthly: 'price_1UkZDVQ4WJOENoxrjASPEY6O',
  plan_custom_member_monthly: 'price_1UkZDWQ4WJOENoxr1Hcyjk7L',
  plan_branded_member_annual: 'price_1UkZDXQ4WJOENoxrcbvnpS8M',
  plan_custom_member_annual: 'price_1UkZDYQ4WJOENoxrEdIQeR7o',
  plan_branded_nonmember_monthly: 'price_1UkZDaQ4WJOENoxrU6fvQnt9',
  plan_custom_nonmember_monthly: 'price_1UkZDfQ4WJOENoxr6Fs0e42C',
  plan_branded_nonmember_annual: 'price_1UkZDhQ4WJOENoxrBkLurKjs',
  plan_custom_nonmember_annual: 'price_1UkZDiQ4WJOENoxrrzzgXe2v',
  // Created Dec 30, 2026 at the new one-time amounts. The Dec 8 setup prices stay active for older checkouts.
  setup_branded_member: 'price_1UsN1AQ4WJOENoxrvBbODwic',
  setup_branded_nonmember: 'price_1UsN1CQ4WJOENoxrj3TTjJDM',
  setup_custom_member: 'price_1UsN1EQ4WJOENoxrp0bIBN4m',
  setup_custom_nonmember: 'price_1UsN1FQ4WJOENoxrDe6H124t',
  setup_extra_screen: 'price_1UsN1HQ4WJOENoxrjW43Kpab',
}

/** Stripe lookup keys for the live prices (additive, on the existing NeuroChiro TV products). Setup keys are the Dec 30, 2026 v2 amounts. */
export const TV_LOOKUP_KEYS: Record<PriceKey, string> = {
  plan_branded_member_monthly: 'nctv_basic_member_monthly_v2',
  plan_custom_member_monthly: 'nctv_custom_member_monthly_v2',
  plan_branded_member_annual: 'nctv_basic_member_annual_v2',
  plan_custom_member_annual: 'nctv_custom_member_annual_v2',
  plan_branded_founding_monthly: 'nctv_basic_member_founding_monthly',
  plan_custom_founding_monthly: 'nctv_custom_member_founding_monthly',
  plan_branded_founding_annual: 'nctv_basic_member_founding_annual',
  plan_custom_founding_annual: 'nctv_custom_member_founding_annual',
  plan_branded_nonmember_founding_monthly: 'nctv_basic_nonmember_founding_monthly',
  plan_custom_nonmember_founding_monthly: 'nctv_custom_nonmember_founding_monthly',
  plan_branded_nonmember_founding_annual: 'nctv_basic_nonmember_founding_annual',
  plan_custom_nonmember_founding_annual: 'nctv_custom_nonmember_founding_annual',
  plan_branded_nonmember_monthly: 'nctv_basic_nonmember_monthly_v2',
  plan_custom_nonmember_monthly: 'nctv_custom_nonmember_monthly_v2',
  plan_branded_nonmember_annual: 'nctv_basic_nonmember_annual_v2',
  plan_custom_nonmember_annual: 'nctv_custom_nonmember_annual_v2',
  extra_monthly: 'nctv_extra_screen_monthly',
  extra_annual: 'nctv_extra_screen_annual',
  setup_branded_member: 'nctv_basic_setup_member_v2',
  setup_branded_nonmember: 'nctv_basic_setup_nonmember_v2',
  setup_custom_member: 'nctv_custom_build_member_v2',
  setup_custom_nonmember: 'nctv_custom_build_nonmember_v2',
  setup_extra_screen: 'nctv_extra_screen_setup',
}

/** Prices the page used before Dec 5, 2026 (plus the $49, $99, $490 and $990 member prices from Dec 2). Listed ones only. Never archived or edited. Nothing in checkout reads them. */
export const TV_LEGACY_PRICE_IDS = {
  plan_branded_nonmember_monthly_99: 'price_1UiGa8Q4WJOENoxrNCxjiKWh',
  plan_branded_nonmember_annual_990: 'price_1UiGa9Q4WJOENoxr08gAVX8L',
  plan_custom_nonmember_monthly_199: 'price_1UiGaCQ4WJOENoxrJrcZt11w',
  plan_custom_nonmember_annual_1990: 'price_1UiGaDQ4WJOENoxrebO8DFxL',
  setup_member_149: 'price_1UiGaLQ4WJOENoxrH7fWofrn',
  setup_nonmember_199: 'price_1UiGaNQ4WJOENoxrKx9rVCnO',
  hardware_99: 'price_1UiGaPQ4WJOENoxrMT4JV5OX',
  // Dec 8, 2026 one-time prices. Left active. Checkout no longer uses them for new signups.
  setup_branded_member_99: 'price_1UkZDkQ4WJOENoxrXTyMBHaV',
  setup_branded_nonmember_199: 'price_1UkZDlQ4WJOENoxrXFjZtPGI',
  setup_custom_member_249: 'price_1UkZDnQ4WJOENoxrpqXsAlHN',
  setup_custom_nonmember_399: 'price_1UkZDqQ4WJOENoxrygcvLoGl',
} as const

/** Env var that overrides each price id, e.g. STRIPE_TV_PLAN_BRANDED_MEMBER_MONTHLY_PRICE_ID. */
export function priceEnvName(key: PriceKey): string {
  return `STRIPE_TV_${key.toUpperCase()}_PRICE_ID`
}

/** The recorded or overridden id for a key, or null when it must be looked up in Stripe by lookup key. */
export function tvPriceId(key: PriceKey, env: Record<string, string | undefined> = process.env): string | null {
  const override = env[priceEnvName(key)]
  if (override && override.startsWith('price_')) return override
  return LIVE_PRICE_IDS[key] ?? null
}

export const TV_PRICE_KEYS = Object.keys(TV_LOOKUP_KEYS) as PriceKey[]

export function isTier(value: unknown): value is TvTier {
  return value === 'branded' || value === 'custom'
}
export function isBilling(value: unknown): value is TvBilling {
  return value === 'monthly' || value === 'annual'
}

export function clampScreens(value: unknown): number {
  const n = Math.floor(Number(value))
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.min(n, TV_MAX_SCREENS)
}

export type TvQuoteLine = { key: PriceKey; label: string; quantity: number; unitDollars: number; recurring: boolean }

export type TvQuote = {
  tier: TvTier
  billing: TvBilling
  audience: TvAudience
  /** True when this office is getting the founding price (one of the first 50, member or non-member). */
  founding: boolean
  screens: number
  lines: TvQuoteLine[]
  /** What renews every month or year. */
  recurringDollars: number
  /** What is charged once, on the first invoice. */
  oneTimeDollars: number
  dueTodayDollars: number
}

export const TIER_LABEL: Record<TvTier, string> = { branded: 'Basic', custom: 'Custom' }
export const BILLING_LABEL: Record<TvBilling, string> = { monthly: 'Monthly', annual: 'Annual' }
export const ONE_TIME_LABEL: Record<TvTier, string> = { branded: 'Setup fee (one time)', custom: 'Build fee (one time)' }
export const EXTRA_SCREEN_SETUP_LABEL = 'Extra TV setup fee (one time)'

export const PERIOD_LABEL: Record<TvBilling, string> = { monthly: '/mo', annual: '/yr' }

/** Line items and totals for one plan choice. Mirrors the Stripe Checkout line items exactly. */
export function tvQuote(input: { tier: TvTier; audience: TvAudience; screens: number; founding?: boolean; billing?: TvBilling }): TvQuote {
  const { tier, audience } = input
  const billing: TvBilling = input.billing === 'annual' ? 'annual' : 'monthly'
  const screens = clampScreens(input.screens)
  const founding = Boolean(input.founding)
  const rate = founding ? (audience === 'member' ? 'founding' : 'nonmemberFounding') : audience
  const keyRate = founding ? (audience === 'member' ? 'founding' : 'nonmember_founding') : audience
  const label = founding ? ' (founding price)' : audience === 'member' ? ' (member price)' : ''
  const planDollars = TV_PRICES[billing][rate][tier]
  const extraDollars = billing === 'annual' ? TV_PRICES.extraScreenAnnual : TV_PRICES.extraScreenMonthly
  const lines: TvQuoteLine[] = [
    { key: `plan_${tier}_${keyRate}_${billing}`, label: `NeuroChiro TV ${TIER_LABEL[tier]}${label}, first screen`, quantity: 1, unitDollars: planDollars, recurring: true },
  ]
  if (screens > 1) {
    lines.push({ key: billing === 'annual' ? 'extra_annual' : 'extra_monthly', label: 'Extra screen in the same office', quantity: screens - 1, unitDollars: extraDollars, recurring: true })
  }
  lines.push({ key: `setup_${tier}_${audience}`, label: ONE_TIME_LABEL[tier], quantity: 1, unitDollars: TV_PRICES.oneTime[tier][audience], recurring: false })
  if (screens > 1) {
    lines.push({ key: 'setup_extra_screen', label: EXTRA_SCREEN_SETUP_LABEL, quantity: screens - 1, unitDollars: TV_PRICES.extraScreenSetup, recurring: false })
  }
  const recurringDollars = lines.filter((l) => l.recurring).reduce((sum, l) => sum + l.unitDollars * l.quantity, 0)
  const oneTimeDollars = lines.filter((l) => !l.recurring).reduce((sum, l) => sum + l.unitDollars * l.quantity, 0)
  return { tier, billing, audience, founding, screens, lines, recurringDollars, oneTimeDollars, dueTodayDollars: recurringDollars + oneTimeDollars }
}

export function dollars(value: number): string {
  return `$${value.toLocaleString('en-US')}`
}

/** One line for the plan card: "Pay annually: $290/yr + $249 setup = $539 today". One checkout, setup included. */
export function annualPayLine(input: { tier: TvTier; audience: TvAudience; founding?: boolean }): string {
  const q = tvQuote({ tier: input.tier, audience: input.audience, screens: 1, founding: input.founding, billing: 'annual' })
  const fee = input.tier === 'branded' ? 'setup' : 'build'
  return `Pay annually: ${dollars(q.recurringDollars)}/yr + ${dollars(q.oneTimeDollars)} ${fee} = ${dollars(q.dueTodayDollars)} today`
}

/**
 * The small price line under the big price on each /tv plan card. Always shows /mo and /yr on every amount,
 * and compares only against the same audience's regular price (members vs members, non-members vs non-members).
 * Annual view, founding: "Founding price, locked in while your plan stays active. Or $49/mo billed monthly. After the first 50 offices: $690/yr."
 */
export function tvCardPriceLine(input: { tier: TvTier; audience: TvAudience; founding: boolean; billing: TvBilling }): string {
  const { tier, audience, founding } = input
  const billing: TvBilling = input.billing === 'annual' ? 'annual' : 'monthly'
  const who = audience === 'member' ? 'member' : 'non-member'
  const rate = founding ? (audience === 'member' ? 'founding' : 'nonmemberFounding') : audience
  const monthly = `${dollars(TV_PRICES.monthly[rate][tier])}/mo`
  const annual = `${dollars(TV_PRICES.annual[rate][tier])}/yr`
  const alternative = billing === 'annual' ? `Or ${monthly} billed monthly.` : `Or ${annual} billed annually.`
  if (!founding) return `${who === 'member' ? 'Member' : 'Non-member'} price. ${alternative}`
  const regularRate = audience === 'member' ? 'member' : 'nonmember'
  const regular = billing === 'annual'
    ? `${dollars(TV_PRICES.annual[regularRate][tier])}/yr`
    : `${dollars(TV_PRICES.monthly[regularRate][tier])}/mo`
  return `Founding price, locked in while your plan stays active. ${alternative} After the first ${TV_FOUNDING_CAP} offices: ${regular}.`
}

/**
 * Stripe Checkout line items for a quote, using only ids already known (recorded or overridden). Keys that are
 * not recorded yet come back as null; the server resolves those by lookup key (see price-ids.ts).
 */
export function knownLineItems(quote: TvQuote, env: Record<string, string | undefined> = process.env): Array<{ key: PriceKey; price: string | null; quantity: number }> {
  return quote.lines.map((line) => ({ key: line.key, price: tvPriceId(line.key, env), quantity: line.quantity }))
}

export type TvStatus = 'pending' | 'active' | 'past_due' | 'canceled' | 'incomplete'

/** Maps a Stripe subscription status onto the NeuroChiro TV status column. */
export function tvStatusFromStripe(status: string | null | undefined): TvStatus {
  switch ((status || '').toLowerCase()) {
    case 'active':
    case 'trialing':
      return 'active'
    case 'past_due':
    case 'unpaid':
    case 'paused':
      return 'past_due'
    case 'canceled':
    case 'incomplete_expired':
      return 'canceled'
    case 'incomplete':
      return 'incomplete'
    default:
      return 'pending'
  }
}
