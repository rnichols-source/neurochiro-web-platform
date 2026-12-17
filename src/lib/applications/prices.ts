import { EUROPEAN_ISO } from '../directory-countries.ts'
import { memberPriceId } from '../membership-levels.ts'
import { activeUsdDoctorPlan } from '../pricing.ts'

export type BillingCycle = 'monthly' | 'annual'

export type DoctorCurrency = 'USD' | 'CAD' | 'AUD' | 'GBP' | 'NZD' | 'EUR' | 'AED'

const ENV_KEY: Record<DoctorCurrency, Record<BillingCycle, string>> = {
  USD: { monthly: 'STRIPE_DOCTOR_PRICE_USD_MONTHLY', annual: 'STRIPE_DOCTOR_PRICE_USD_ANNUAL' },
  CAD: { monthly: 'STRIPE_DOCTOR_PRICE_CAD_MONTHLY', annual: 'STRIPE_DOCTOR_PRICE_CAD_ANNUAL' },
  AUD: { monthly: 'STRIPE_DOCTOR_PRICE_AUD_MONTHLY', annual: 'STRIPE_DOCTOR_PRICE_AUD_ANNUAL' },
  GBP: { monthly: 'STRIPE_DOCTOR_PRICE_GBP_MONTHLY', annual: 'STRIPE_DOCTOR_PRICE_GBP_ANNUAL' },
  NZD: { monthly: 'STRIPE_DOCTOR_PRICE_NZD_MONTHLY', annual: 'STRIPE_DOCTOR_PRICE_NZD_ANNUAL' },
  EUR: { monthly: 'STRIPE_DOCTOR_PRICE_EUR_MONTHLY', annual: 'STRIPE_DOCTOR_PRICE_EUR_ANNUAL' },
  AED: { monthly: 'STRIPE_DOCTOR_PRICE_AED_MONTHLY', annual: 'STRIPE_DOCTOR_PRICE_AED_ANNUAL' },
}

export type LocalTierId = 'member' | 'growth' | 'done_for_you'

/**
 * Monthly amounts in each local currency for Member, Growth, and Done For You.
 * Annual is 10 times monthly (two months free). These match the currency_options
 * on the six STRIPE_DOCTOR_* prices. USD stays in the membership price config.
 */
export const LOCAL_TIER_MONTHLY: Record<Exclude<DoctorCurrency, 'USD'>, Record<LocalTierId, number>> = {
  CAD: { member: 139, growth: 359, done_for_you: 719 },
  AUD: { member: 159, growth: 389, done_for_you: 779 },
  GBP: { member: 79, growth: 199, done_for_you: 389 },
  NZD: { member: 189, growth: 469, done_for_you: 939 },
  EUR: { member: 89, growth: 229, done_for_you: 469 },
  AED: { member: 364, growth: 919, done_for_you: 1829 },
}

const LOCAL_PREFIX: Record<Exclude<DoctorCurrency, 'USD'>, string> = {
  CAD: 'CA$',
  AUD: 'A$',
  NZD: 'NZ$',
  GBP: '£',
  EUR: '€',
  AED: 'AED ',
}

export function formatLocalAmount(amount: number, currency: DoctorCurrency): string {
  const text = amount.toLocaleString('en-US')
  if (currency === 'USD') return `$${text}`
  return `${LOCAL_PREFIX[currency]}${text}`
}

export function localTierAmount(currency: DoctorCurrency, tier: LocalTierId, cycle: BillingCycle): number | null {
  if (currency === 'USD') return null
  const monthly = LOCAL_TIER_MONTHLY[currency][tier]
  return cycle === 'annual' ? monthly * 10 : monthly
}

/** "CA$139 per month" or "£790 per year". Null for USD, which uses the membership config. */
export function localTierLabel(currency: DoctorCurrency, tier: LocalTierId, cycle: BillingCycle): string | null {
  const amount = localTierAmount(currency, tier, cycle)
  if (amount == null) return null
  const money = formatLocalAmount(amount, currency)
  return cycle === 'annual' ? `${money} per year` : `${money} per month`
}

export function localTierSlash(currency: DoctorCurrency, tier: LocalTierId, cycle: BillingCycle): string | null {
  const amount = localTierAmount(currency, tier, cycle)
  if (amount == null) return null
  return `${formatLocalAmount(amount, currency)}/${cycle === 'annual' ? 'yr' : 'mo'}`
}

/** Member labels, from the local tier table. Growth and Done For You use localTierLabel. */
const KNOWN_LABELS: Partial<Record<DoctorCurrency, Partial<Record<BillingCycle, string>>>> = Object.fromEntries(
  (Object.keys(LOCAL_TIER_MONTHLY) as Array<Exclude<DoctorCurrency, 'USD'>>).map((currency) => [
    currency,
    {
      monthly: localTierLabel(currency, 'member', 'monthly') || undefined,
      annual: localTierLabel(currency, 'member', 'annual') || undefined,
    },
  ]),
)

const europeanCountries = new Set(EUROPEAN_ISO.filter((code) => code !== 'GB'))

export function currencyForCountry(country: string | null | undefined): DoctorCurrency {
  const code = (country || 'US').trim().toUpperCase()
  if (code === 'UK') return 'GBP'
  if (code === 'GB') return 'GBP'
  if (code === 'CA') return 'CAD'
  if (code === 'AU') return 'AUD'
  if (code === 'NZ') return 'NZD'
  if (code === 'AE' || code === 'UAE') return 'AED'
  if (europeanCountries.has(code) || code === 'EU') return 'EUR'
  return 'USD'
}

export function priceEnvName(currency: DoctorCurrency, cycle: BillingCycle): string {
  return ENV_KEY[currency][cycle]
}

export function priceIdFor(
  currency: DoctorCurrency,
  cycle: BillingCycle,
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (currency === 'USD') {
    const member = memberPriceId(cycle, env)
    if (member) return member
  }
  const value = (env[priceEnvName(currency, cycle)] || '').trim()
  return value.startsWith('price_') ? value : ''
}

/** Env names with no Stripe price id. The plan option is hidden when one of these is missing. */
export function unconfiguredDoctorPriceEnvs(env: NodeJS.ProcessEnv = process.env): string[] {
  const missing: string[] = []
  for (const currency of Object.keys(ENV_KEY) as DoctorCurrency[]) {
    for (const cycle of ['monthly', 'annual'] as const) {
      const name = priceEnvName(currency, cycle)
      if (!priceIdFor(currency, cycle, env)) missing.push(name)
    }
  }
  return missing
}

export function knownPlanLabel(currency: DoctorCurrency, cycle: BillingCycle, now: number = Date.now()): string {
  if (currency === 'USD') {
    if (memberPriceId(cycle)) {
      return cycle === 'monthly' ? '$99 per month' : '$990 per year'
    }
    const plan = activeUsdDoctorPlan(now)
    return cycle === 'monthly' ? plan.perMonthLong : plan.perYearLong
  }
  return KNOWN_LABELS[currency]?.[cycle] || `${cycle === 'monthly' ? 'Monthly' : 'Annual'} (${currency})`
}

/** The printed label for a non-USD currency and cycle, or null when none is set. USD is date-aware, use knownPlanLabel. */
export function localPlanLabel(currency: DoctorCurrency, cycle: BillingCycle): string | null {
  return KNOWN_LABELS[currency]?.[cycle] || null
}

export type PriceCurrencyOption = { unit_amount?: number | null }

export type PriceForCurrency = {
  currency?: string | null
  unit_amount?: number | null
  currency_options?: Record<string, PriceCurrencyOption> | null
}

/** Pick the unit amount for a doctor's currency from a Stripe price and its currency_options. */
export function amountForCurrency(
  price: PriceForCurrency,
  wanted?: string | null,
): { currency: string; unitAmount: number | null; matched: boolean } {
  const base = (price.currency || 'usd').toLowerCase()
  const target = (wanted || base).toLowerCase()
  if (target === base) return { currency: base, unitAmount: price.unit_amount ?? null, matched: true }
  const option = price.currency_options?.[target]
  if (option && typeof option.unit_amount === 'number') {
    return { currency: target, unitAmount: option.unit_amount, matched: true }
  }
  return { currency: base, unitAmount: price.unit_amount ?? null, matched: false }
}

export function priceSupportsCurrency(price: PriceForCurrency, wanted: string): boolean {
  return amountForCurrency(price, wanted).matched
}

export function formatStripeAmount(unitAmount: number | null | undefined, currency: string): string | null {
  if (unitAmount == null || !Number.isFinite(unitAmount)) return null
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(unitAmount / 100)
  } catch {
    return null
  }
}

export function planLabel(currency: DoctorCurrency, cycle: BillingCycle, unitAmount?: number | null, now: number = Date.now()): string {
  const fromStripe = formatStripeAmount(unitAmount, currency)
  if (fromStripe) {
    return cycle === 'monthly' ? `${fromStripe} per month` : `${fromStripe} per year`
  }
  return knownPlanLabel(currency, cycle, now)
}
