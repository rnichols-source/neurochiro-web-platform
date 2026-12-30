import 'server-only'

import { stripe } from '@/lib/stripe'
import { knownLineItems, TIER_LABEL, TV_LOOKUP_KEYS, tvPriceId, type TvQuote } from './plans.ts'
import { prepaidLineName } from './prepay.ts'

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

type CheckoutLine =
  | { price: string; quantity: number }
  | { price_data: { currency: string; unit_amount: number; product_data: { name: string; metadata: Record<string, string> } }; quantity: number }

const amountCache = new Map<string, { cents: number; currency: string; at: number }>()

async function recurringAmount(priceId: string): Promise<{ cents: number; currency: string }> {
  const hit = amountCache.get(priceId)
  if (hit && Date.now() - hit.at < TTL_MS) return hit
  const price = await stripe.prices.retrieve(priceId)
  if (typeof price.unit_amount !== 'number' || !price.recurring) throw new Error(`bad_recurring_price:${priceId}`)
  const value = { cents: price.unit_amount, currency: price.currency, at: Date.now() }
  amountCache.set(priceId, value)
  return value
}

/**
 * Prepay reservation line items (before January 1, 2027). The recurring prices stay on the subscription (which
 * trials until the end of the prepaid period), and each recurring line is ALSO charged today once, as a one-time
 * line at the exact amount Stripe has on the recurring price, named with the prepaid dates. The setup or build fee
 * and any extra TV setup fees are charged today as usual, once. Throws if Stripe's amount does not match the page,
 * so checkout never opens wrong.
 */
export async function prepayCheckoutLineItems(quote: TvQuote): Promise<CheckoutLine[]> {
  const base = await checkoutLineItems(quote)
  const out: CheckoutLine[] = []
  for (let i = 0; i < quote.lines.length; i += 1) {
    const line = quote.lines[i]
    const item = base[i]
    out.push(item)
    if (!line.recurring) continue
    const { cents, currency } = await recurringAmount(item.price)
    if (cents !== Math.round(line.unitDollars * 100)) throw new Error(`price_mismatch:${line.key}`)
    out.push({
      price_data: {
        currency,
        unit_amount: cents,
        product_data: {
          name: prepaidLineName(TIER_LABEL[quote.tier], quote.billing, line.key.startsWith('extra_')),
          metadata: { type: 'neurochiro_tv', prepaid: '1', key: line.key },
        },
      },
      quantity: item.quantity,
    })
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
