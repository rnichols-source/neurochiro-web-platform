import 'server-only'

import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { commitmentState, type CommitmentState } from './commitment.ts'
import { commitmentMetadataForSubscription } from './commitment-meta.ts'
import type { AgreementPlan } from './text.ts'

function idOf(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value && typeof (value as { id: unknown }).id === 'string') return (value as { id: string }).id
  return null
}

function intervalOf(sub: Stripe.Subscription): string | null {
  return sub.items?.data?.[0]?.price?.recurring?.interval || null
}

/**
 * Writes the 6-month commitment onto a monthly subscription, counted from the subscription start date.
 * Signing does not matter here: the lock holds whether or not the member has signed yet.
 * Safe to call twice (an existing commitment_ends_at is never changed). Never throws.
 */
export async function stampCommitmentOnSubscription(sub: Stripe.Subscription): Promise<void> {
  try {
    const metadata = commitmentMetadataForSubscription({
      interval: intervalOf(sub),
      startDate: sub.start_date,
      metadata: sub.metadata as Record<string, string> | null,
    })
    if (!metadata) return
    await stripe.subscriptions.update(sub.id, { metadata })
  } catch (error) {
    console.error('[membership-agreement] could not stamp commitment', error instanceof Error ? error.name : 'error')
  }
}

/** checkout.session.completed: a new membership subscription gets its commitment. Never throws. */
export async function stampCommitmentFromCheckout(session: Stripe.Checkout.Session): Promise<void> {
  try {
    if (session.mode !== 'subscription') return
    const subscriptionId = idOf(session.subscription)
    if (!subscriptionId) return
    const sub = await stripe.subscriptions.retrieve(subscriptionId)
    await stampCommitmentOnSubscription(sub)
  } catch (error) {
    console.error('[membership-agreement] could not read checkout subscription', error instanceof Error ? error.name : 'error')
  }
}

/**
 * Is this customer inside a monthly commitment? Reads commitment_ends_at from their subscriptions.
 * No database needed, so the billing page and the portal lock work even before the agreement tables exist.
 */
export async function commitmentForCustomer(customerId: string, now: Date = new Date()): Promise<CommitmentState> {
  try {
    const subs = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 10 })
    let latest: string | null = null
    for (const sub of subs.data) {
      if (sub.status !== 'active' && sub.status !== 'past_due' && sub.status !== 'trialing') continue
      const end = sub.metadata?.commitment_ends_at
      if (end && (!latest || end > latest)) latest = end
    }
    return commitmentState(latest, now)
  } catch {
    return { inCommitment: false, endsAt: null }
  }
}

export type SubscriptionFacts = {
  plan: AgreementPlan
  priceLabel: string
  currency: string
  customerId: string | null
  subscriptionId: string
  commitmentEndsAt: string | null
}

function moneyLabel(amountCents: number, currency: string, plan: AgreementPlan): string {
  const code = (currency || 'usd').toUpperCase()
  const whole = amountCents % 100 === 0
  const text = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(amountCents / 100)
  return `${text} per ${plan === 'annual' ? 'year' : 'month'}`
}

function factsFrom(sub: Stripe.Subscription): SubscriptionFacts {
  const price = sub.items?.data?.[0]?.price
  const plan: AgreementPlan = price?.recurring?.interval === 'year' ? 'annual' : 'monthly'
  const billed = (sub.currency || price?.currency || 'usd').toLowerCase()
  const option = billed === (price?.currency || '').toLowerCase() ? null : price?.currency_options?.[billed]
  const amount = option && typeof option.unit_amount === 'number' ? option.unit_amount : price?.unit_amount
  const currency = option && typeof option.unit_amount === 'number' ? billed : (price?.currency || 'usd')
  return {
    plan,
    priceLabel: typeof amount === 'number' ? moneyLabel(amount, currency, plan) : '',
    currency: currency.toUpperCase(),
    customerId: idOf(sub.customer),
    subscriptionId: sub.id,
    commitmentEndsAt: (sub.metadata?.commitment_ends_at as string | undefined) || null,
  }
}

/** Plan, price and commitment date for a member, from their Stripe subscription. Null when there is none. */
export async function subscriptionFacts(input: { subscriptionId?: string | null; customerId?: string | null }): Promise<SubscriptionFacts | null> {
  try {
    if (input.subscriptionId) {
      return factsFrom(await stripe.subscriptions.retrieve(input.subscriptionId, { expand: ['items.data.price.currency_options'] }))
    }
    if (!input.customerId) return null
    const subs = await stripe.subscriptions.list({
      customer: input.customerId,
      status: 'all',
      limit: 5,
      expand: ['data.items.data.price.currency_options'],
    })
    const live = subs.data.find((sub) => sub.status === 'active' || sub.status === 'trialing' || sub.status === 'past_due')
    return live ? factsFrom(live) : null
  } catch (error) {
    console.error('[membership-agreement] could not read subscription', error instanceof Error ? error.name : 'error')
    return null
  }
}
