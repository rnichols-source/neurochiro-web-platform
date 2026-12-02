/**
 * NeuroChiro TV pricing and Stripe price ids. Pure: safe to import from client and server code and from node tests.
 *
 * Prices approved by Dr. Ray on Dec 2, 2026. Price ids are live Stripe ids (not secrets). Each one can be
 * overridden with an env var (for example a test-mode id on a preview) named in PRICE_ENV below.
 */

export type TvTier = 'branded' | 'custom'
export type TvBilling = 'monthly' | 'annual'
export type TvAudience = 'member' | 'nonmember'

export const TV_METADATA_TYPE = 'neurochiro_tv'
export const TV_MAX_SCREENS = 10
export const TV_CHANGES_DEADLINE_DAY = 20

/** Whole-dollar prices shown on the page. */
export const TV_PRICES = {
  plan: {
    member: { branded: { monthly: 49, annual: 490 }, custom: { monthly: 99, annual: 990 } },
    nonmember: { branded: { monthly: 99, annual: 990 }, custom: { monthly: 199, annual: 1990 } },
  },
  setup: { member: 149, nonmember: 199 },
  extraScreen: { monthly: 19, annual: 190 },
  /** One-time per player box on monthly plans. Free on annual plans. */
  hardware: 99,
} as const

type PriceKey =
  | `plan_${TvTier}_${TvAudience}_${TvBilling}`
  | `extra_${TvBilling}`
  | `setup_${TvAudience}`
  | 'hardware'

const LIVE_PRICE_IDS: Record<PriceKey, string> = {
  plan_branded_member_monthly: 'price_1UiGZxQ4WJOENoxrm0TM1ghX',
  plan_branded_member_annual: 'price_1UiGa0Q4WJOENoxrkje7z6aY',
  plan_custom_member_monthly: 'price_1UiGa3Q4WJOENoxrCzq0dEyC',
  plan_custom_member_annual: 'price_1UiGa5Q4WJOENoxrDlwlrw0C',
  plan_branded_nonmember_monthly: 'price_1UiGa8Q4WJOENoxrNCxjiKWh',
  plan_branded_nonmember_annual: 'price_1UiGa9Q4WJOENoxr08gAVX8L',
  plan_custom_nonmember_monthly: 'price_1UiGaCQ4WJOENoxrJrcZt11w',
  plan_custom_nonmember_annual: 'price_1UiGaDQ4WJOENoxrebO8DFxL',
  extra_monthly: 'price_1UiGaGQ4WJOENoxrlvAUbzgo',
  extra_annual: 'price_1UiGaJQ4WJOENoxrBfFWni0F',
  setup_member: 'price_1UiGaLQ4WJOENoxrH7fWofrn',
  setup_nonmember: 'price_1UiGaNQ4WJOENoxrKx9rVCnO',
  hardware: 'price_1UiGaPQ4WJOENoxrMT4JV5OX',
}

/** Env var that overrides each price id, e.g. STRIPE_TV_PLAN_BRANDED_MEMBER_MONTHLY_PRICE_ID. */
export function priceEnvName(key: PriceKey): string {
  return `STRIPE_TV_${key.toUpperCase()}_PRICE_ID`
}

export function tvPriceId(key: PriceKey, env: Record<string, string | undefined> = process.env): string {
  const override = env[priceEnvName(key)]
  return override && override.startsWith('price_') ? override : LIVE_PRICE_IDS[key]
}

export const TV_PRICE_KEYS = Object.keys(LIVE_PRICE_IDS) as PriceKey[]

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
  screens: number
  lines: TvQuoteLine[]
  /** What renews every month or year. */
  recurringDollars: number
  /** What is charged once, on the first invoice. */
  oneTimeDollars: number
  dueTodayDollars: number
  /** Annual plans: what the same setup would cost on monthly billing for 12 months, minus the annual price. */
  annualSavingsDollars: number
}

export const TIER_LABEL: Record<TvTier, string> = { branded: 'Branded', custom: 'Custom' }
export const BILLING_LABEL: Record<TvBilling, string> = { monthly: 'Monthly', annual: 'Annual' }

/** Line items and totals for one plan choice. Mirrors the Stripe Checkout line items exactly. */
export function tvQuote(input: { tier: TvTier; billing: TvBilling; audience: TvAudience; screens: number }): TvQuote {
  const { tier, billing, audience } = input
  const screens = clampScreens(input.screens)
  const lines: TvQuoteLine[] = [
    {
      key: `plan_${tier}_${audience}_${billing}`,
      label: `NeuroChiro TV ${TIER_LABEL[tier]}${audience === 'member' ? ' (member price)' : ''}, first screen`,
      quantity: 1,
      unitDollars: TV_PRICES.plan[audience][tier][billing],
      recurring: true,
    },
  ]
  if (screens > 1) {
    lines.push({
      key: `extra_${billing}`,
      label: 'Extra screen in the same office',
      quantity: screens - 1,
      unitDollars: TV_PRICES.extraScreen[billing],
      recurring: true,
    })
  }
  if (tier === 'custom') {
    lines.push({ key: `setup_${audience}`, label: 'Custom setup (one time)', quantity: 1, unitDollars: TV_PRICES.setup[audience], recurring: false })
  }
  if (billing === 'monthly') {
    lines.push({ key: 'hardware', label: 'Player box (one time, per TV)', quantity: screens, unitDollars: TV_PRICES.hardware, recurring: false })
  }
  const recurringDollars = lines.filter((l) => l.recurring).reduce((sum, l) => sum + l.unitDollars * l.quantity, 0)
  const oneTimeDollars = lines.filter((l) => !l.recurring).reduce((sum, l) => sum + l.unitDollars * l.quantity, 0)
  let annualSavingsDollars = 0
  if (billing === 'annual') {
    const monthly = TV_PRICES.plan[audience][tier].monthly + (screens - 1) * TV_PRICES.extraScreen.monthly
    annualSavingsDollars = monthly * 12 - recurringDollars + screens * TV_PRICES.hardware
  }
  return { tier, billing, audience, screens, lines, recurringDollars, oneTimeDollars, dueTodayDollars: recurringDollars + oneTimeDollars, annualSavingsDollars }
}

export function dollars(value: number): string {
  return `$${value.toLocaleString('en-US')}`
}

/** Stripe Checkout line items for a quote. */
export function checkoutLineItems(quote: TvQuote, env: Record<string, string | undefined> = process.env): Array<{ price: string; quantity: number }> {
  return quote.lines.map((line) => ({ price: tvPriceId(line.key, env), quantity: line.quantity }))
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
