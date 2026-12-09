'use server'

import { headers } from 'next/headers'
import { stripe } from '@/lib/stripe'
import { rateLimit } from '@/lib/rate-limit'
import { setSubscriptionStatus, tvByToken } from '@/lib/tv/store'
import { isPrepayPeriod } from '@/lib/tv/prepay'
import { sendPrelaunchRefundEmail } from '@/lib/tv/emails'

export type TvBillingResult = { url: string } | { error: string }

const limiter = rateLimit('tv-billing', { maxRequests: 6, windowMs: 60_000 })

async function siteBase(): Promise<string> {
  if (process.env.VERCEL_ENV === 'production') return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') || h.get('host')
  if (host) return `${host.startsWith('localhost') ? 'http' : 'https'}://${host}`
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

/**
 * Opens the Stripe customer portal for one NeuroChiro TV subscription. The private link token is the login, the
 * same as the intake and request pages. NeuroChiro TV always has its own Stripe customer, so the portal never
 * shows a membership. "cancel" opens straight on the cancel step for this subscription only.
 */
export async function openTvBilling(token: string, mode: 'manage' | 'cancel'): Promise<TvBillingResult> {
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (!limiter.check(ip).allowed) return { error: 'Too many tries. Wait a minute and try again.' }
  const row = await tvByToken(token)
  if (!row || !row.customerId) return { error: 'We could not find your subscription. Reply to any NeuroChiro TV email and we will help.' }
  const returnUrl = `${await siteBase()}/tv/manage/${token}`
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: row.customerId,
      return_url: returnUrl,
      ...(mode === 'cancel' && row.subscriptionId
        ? { flow_data: { type: 'subscription_cancel' as const, subscription_cancel: { subscription: row.subscriptionId }, after_completion: { type: 'redirect' as const, redirect: { return_url: returnUrl } } } }
        : {}),
    })
    return { url: session.url }
  } catch (error) {
    console.error('[neurochiro-tv] billing portal failed', error instanceof Error ? error.message : 'error')
    return { error: 'The billing page did not open. Reply to any NeuroChiro TV email and we will take care of it.' }
  }
}

export type TvRefundResult = { ok: true; refundedCents: number } | { error: string }

/**
 * Before January 1, 2027 (the plan start), cancelling a reservation is a full refund: the subscription is canceled
 * right away and every successful payment on this NeuroChiro TV customer is refunded in full (setup or build fee and
 * the prepaid period). NeuroChiro TV always has its own Stripe customer, so this never touches a membership charge.
 * Refunds use idempotency keys, so a double click cannot refund twice. Dr. Ray gets an email either way.
 */
export async function cancelTvReservation(token: string): Promise<TvRefundResult> {
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (!limiter.check(ip).allowed) return { error: 'Too many tries. Wait a minute and try again.' }
  if (!isPrepayPeriod()) return { error: 'Your plan has started. Use Cancel my subscription instead.' }
  const row = await tvByToken(token)
  if (!row || !row.customerId || !row.subscriptionId) return { error: 'We could not find your reservation. Reply to any NeuroChiro TV email and we will help.' }
  try {
    const sub = await stripe.subscriptions.retrieve(row.subscriptionId)
    if (sub.metadata?.type !== 'neurochiro_tv' || (typeof sub.customer === 'string' ? sub.customer : sub.customer.id) !== row.customerId) {
      return { error: 'We could not find your reservation. Reply to any NeuroChiro TV email and we will help.' }
    }
    if (sub.status !== 'canceled') {
      await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, prelaunch_refund: '1' } })
      await stripe.subscriptions.cancel(sub.id)
    }
    let refundedCents = 0
    const charges = await stripe.charges.list({ customer: row.customerId, limit: 100 })
    for (const charge of charges.data) {
      if (charge.status !== 'succeeded' || !charge.paid) continue
      const remaining = charge.amount - charge.amount_refunded
      if (remaining <= 0) continue
      await stripe.refunds.create({ charge: charge.id, reason: 'requested_by_customer', metadata: { type: 'neurochiro_tv', prelaunch_refund: '1' } }, { idempotencyKey: `tv-prelaunch-refund-${charge.id}` })
      refundedCents += remaining
    }
    await setSubscriptionStatus(sub.id, 'canceled')
    await sendPrelaunchRefundEmail(row, refundedCents, true)
    return { ok: true, refundedCents }
  } catch (error) {
    console.error('[neurochiro-tv] prelaunch refund failed', error instanceof Error ? error.message : 'error')
    await sendPrelaunchRefundEmail(row, 0, false)
    return { error: 'We could not finish that online. Dr. Ray has been told and will refund you by hand. Reply to any NeuroChiro TV email if you have questions.' }
  }
}
