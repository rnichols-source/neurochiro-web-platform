import {
  DOCTOR_MEMBERSHIP_PRICES,
  formatPlanMoney,
  planPriceId,
  type BillingCycle,
  type DoctorPlanId,
} from '../membership-levels.ts'
import { formatStripeAmount, localTierLabel, priceIdFor, type DoctorCurrency } from './prices.ts'

const CURRENCIES = new Set<DoctorCurrency>(['USD', 'CAD', 'AUD', 'GBP', 'NZD', 'EUR', 'AED'])

function asCurrency(value: string): DoctorCurrency {
  const code = value.toUpperCase()
  return CURRENCIES.has(code as DoctorCurrency) ? code as DoctorCurrency : 'USD'
}

/**
 * Stripe price charged for the level and interval chosen on the application.
 * A configured STRIPE_DOCTOR_* price wins for every country.
 * Member falls back to the older per-country price only when that id is unset.
 */
export function applicationChargePriceId(input: {
  tier: DoctorPlanId
  cycle: BillingCycle
  currency: string
  env?: NodeJS.ProcessEnv
}): string {
  const env = input.env || process.env
  const configured = planPriceId(input.tier, input.cycle, env)
  if (configured) return configured
  if (input.tier !== 'member') return ''
  return priceIdFor(asCurrency(input.currency || 'USD'), input.cycle, env)
}

/** Label stored on the application and used in approval email. Stripe's amount wins when we have it. */
export function applicationPriceLabel(
  tier: DoctorPlanId,
  cycle: BillingCycle,
  unitAmount?: number | null,
  currency = 'usd',
): string {
  const fromStripe = formatStripeAmount(unitAmount, currency)
  if (fromStripe) return cycle === 'annual' ? `${fromStripe} per year` : `${fromStripe} per month`
  const local = localTierLabel(asCurrency(currency), tier, cycle)
  if (local) return local
  const price = DOCTOR_MEMBERSHIP_PRICES[tier]
  const amount = formatPlanMoney(cycle === 'annual' ? price.annual : price.monthly)
  return cycle === 'annual' ? `${amount} per year` : `${amount} per month`
}
