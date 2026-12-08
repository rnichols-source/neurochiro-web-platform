import { priceEnvName, type BillingCycle, type DoctorCurrency } from '../applications/prices.ts'

const CURRENCIES: DoctorCurrency[] = ['USD', 'CAD', 'AUD', 'GBP', 'NZD', 'EUR', 'AED']
const CYCLES: BillingCycle[] = ['monthly', 'annual']

function priceIds(values: Array<string | undefined>): string[] {
  return values.map((value) => (value || '').trim()).filter((value) => value.startsWith('price_'))
}

/**
 * US $99/month and $990/year prices. New members stopped getting these on Dec 1, 2026,
 * but existing members (and held-rate links) still pay them, so they stay recognized
 * after the env vars move to the $199 / $1,990 prices.
 */
export const LEGACY_USD_DOCTOR_PRICE_IDS = ['price_1UGgOFQ4WJOENoxrd8vdS7Yu', 'price_1UIT2kQ4WJOENoxr52VvUYoz']

export function doctorPriceIds(env: NodeJS.ProcessEnv = process.env): string[] {
  const ids = priceIds([
    env.STRIPE_DOCTOR_MONTHLY_PRICE_ID,
    env.STRIPE_DOCTOR_ANNUAL_PRICE_ID,
    ...CURRENCIES.flatMap((currency) => CYCLES.map((cycle) => env[priceEnvName(currency, cycle)])),
  ])
  for (const id of LEGACY_USD_DOCTOR_PRICE_IDS) {
    if (!ids.includes(id)) ids.push(id)
  }
  return ids
}

export function studentPriceIds(env: NodeJS.ProcessEnv = process.env): string[] {
  return priceIds([
    env.STRIPE_STUDENT_MEMBERSHIP_MONTHLY_PRICE_ID,
    env.STRIPE_STUDENT_MONTHLY_PRICE_ID,
    env.STRIPE_STUDENT_MEMBERSHIP_ANNUAL_PRICE_ID,
    env.STRIPE_STUDENT_ANNUAL_PRICE_ID,
  ])
}
