import 'server-only'

import { stripe } from '@/lib/stripe'
import { foundingState, type FoundingState } from './founding.ts'
import { foundingPlanPriceIds } from './price-ids.ts'
import { TV_METADATA_TYPE } from './plans.ts'

const COUNTED = ['active', 'trialing', 'past_due'] as const
let cached: { at: number; taken: number | null } | null = null
const TTL_MS = 20_000

/**
 * Real founding offices, members and non-members together: subscriptions that are on a founding plan price and still active, trialing or past due,
 * plus founding checkouts that are open right now (each holds its spot until it completes or expires).
 * Returns null when Stripe cannot be read or the founding prices do not exist yet.
 */
export async function countFoundingOffices(): Promise<number | null> {
  try {
    const priceIds = await foundingPlanPriceIds()
    // All eight founding prices (member and non-member) must resolve, or the count would be too low.
    if (priceIds.length < 8) return null
    const subs = new Set<string>()
    for (const priceId of priceIds) {
      for (const status of COUNTED) {
        let startingAfter: string | undefined
        for (let page = 0; page < 5; page += 1) {
          const listed = await stripe.subscriptions.list({ price: priceId, status, limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) })
          for (const s of listed.data) subs.add(s.id)
          if (!listed.has_more || listed.data.length === 0) break
          startingAfter = listed.data[listed.data.length - 1]?.id
        }
      }
    }
    let holds = 0
    let startingAfter: string | undefined
    for (let page = 0; page < 5; page += 1) {
      const listed = await stripe.checkout.sessions.list({ status: 'open', limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) })
      for (const s of listed.data) if (s.metadata?.type === TV_METADATA_TYPE && s.metadata?.founding === '1') holds += 1
      if (!listed.has_more || listed.data.length === 0) break
      startingAfter = listed.data[listed.data.length - 1]?.id
    }
    return subs.size + holds
  } catch (error) {
    console.error('[neurochiro-tv] founding count failed', error instanceof Error ? error.message : 'error')
    return null
  }
}

export async function currentFoundingState(): Promise<FoundingState> {
  if (!cached || Date.now() - cached.at > TTL_MS) cached = { at: Date.now(), taken: await countFoundingOffices() }
  return foundingState(cached.taken)
}

/** Skips the short cache. Checkout uses this so a spot is never given away from a stale count. */
export async function freshFoundingState(): Promise<FoundingState> {
  cached = { at: Date.now(), taken: await countFoundingOffices() }
  return foundingState(cached.taken)
}
