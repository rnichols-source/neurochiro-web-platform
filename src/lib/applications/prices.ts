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

/** Labels already printed on the live Payment Links and country pages. Stripe amounts win when we can read the Price. USD is date-aware in knownPlanLabel. */
const KNOWN_LABELS: Partial<Record<DoctorCurrency, Partial<Record<BillingCycle, string>>>> = {
  CAD: { monthly: 'CA$139 per month', annual: 'CA$1,390 per year' },
  AUD: { monthly: 'A$129 per month', annual: 'A$1,290 per year' },
  GBP: { monthly: '£79 per month', annual: '£790 per year' },
  // Read from the live Stripe account (Aligned Ventures) on 3 Dec 2026: NZ Founding and EU Founding prices.
  NZD: { monthly: 'NZ$139 per month', annual: 'NZ$1,390 per year' },
  EUR: { monthly: '€79 per month', annual: '€790 per year' },
  // Dubai: Stripe has one recurring AED price (AED 364 per month). The AED annual price is a one-time charge, not a subscription, so no annual label.
  AED: { monthly: 'AED 364 per month' },
}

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
