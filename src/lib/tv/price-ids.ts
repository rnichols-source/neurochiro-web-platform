import 'server-only'

import { stripe } from '@/lib/stripe'
import { knownLineItems, TV_LOOKUP_KEYS, tvPriceId, type TvQuote } from './plans.ts'

const cache = new Map<string, { id: string; at: number }>()
const TTL_MS = 5 * 60_000

/** Finds an active Stripe price by lookup key. Used for prices that are not recorded in plans.ts yet. */
async function byLookupKey(lookupKey: string): Promise<string | null> {
  const hit = cache.get(lookupKey)
  if (hit && Date.now() - hit.at < TTL_MS) return hit.id
  const found = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 })
  const id = found.data[0]?.id
  if (!id) return null
  cache.set(lookupKey, { id, at: Date.now() })
  return id
}

/** Stripe Checkout line items for a quote. Throws when a price does not exist in Stripe, so checkout never opens wrong. */
export async function checkoutLineItems(quote: TvQuote): Promise<Array<{ price: string; quantity: number }>> {
  const out: Array<{ price: string; quantity: number }> = []
  for (const item of knownLineItems(quote)) {
    const price = item.price ?? (await byLookupKey(TV_LOOKUP_KEYS[item.key]))
    if (!price) throw new Error(`missing_stripe_price:${TV_LOOKUP_KEYS[item.key]}`)
    out.push({ price, quantity: item.quantity })
  }
  return out
}

/** Price ids behind the founding plans (Basic and Custom, monthly and annual, member and non-member). */
export async function foundingPlanPriceIds(): Promise<string[]> {
  const keys = [
    'plan_branded_founding_monthly',
    'plan_custom_founding_monthly',
    'plan_branded_founding_annual',
    'plan_custom_founding_annual',
    'plan_branded_nonmember_founding_monthly',
    'plan_custom_nonmember_founding_monthly',
    'plan_branded_nonmember_founding_annual',
    'plan_custom_nonmember_founding_annual',
  ] as const
  const ids: string[] = []
  for (const key of keys) {
    const id = tvPriceId(key) ?? (await byLookupKey(TV_LOOKUP_KEYS[key]))
    if (id) ids.push(id)
  }
  return ids
}
