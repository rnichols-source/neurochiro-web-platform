import 'server-only'

import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { clampScreens, isBilling, isTier, TV_METADATA_TYPE, tvStatusFromStripe } from './plans.ts'
import { sendPaidEmails, sendPrelaunchCancelNotice } from './emails.ts'
import { isPrepayPeriod } from './prepay.ts'
import { mintOfficeCodes } from './qr-store.ts'
import { setSubscriptionStatus, upsertTvCheckout, type TvAddress, type TvSubscription } from './store.ts'

function idOf(value: unknown): string | null {
  if (typeof value === 'string' && value) return value
  if (value && typeof value === 'object' && 'id' in value && typeof (value as { id: unknown }).id === 'string') return (value as { id: string }).id
  return null
}

export function isTvMetadata(metadata: { type?: string | null } | null | undefined): boolean {
  return metadata?.type === TV_METADATA_TYPE
}

function shippingFrom(session: Stripe.Checkout.Session): { name: string | null; address: TvAddress | null } {
  // Newer API versions put it under collected_information; older ones under shipping_details.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = session as any
  const shipping = s.collected_information?.shipping_details || s.shipping_details || null
  if (!shipping?.address) return { name: shipping?.name || null, address: null }
  const a = shipping.address
  return {
    name: shipping.name || null,
    address: { line1: a.line1, line2: a.line2, city: a.city, state: a.state, postal_code: a.postal_code, country: a.country },
  }
}

/**
 * Records a completed NeuroChiro TV checkout and sends the paid emails once.
 * Safe to call from the webhook and from the welcome page for the same session.
 */
export async function recordTvCheckout(session: Stripe.Checkout.Session): Promise<{ row: TvSubscription } | { error: string }> {
  const meta = session.metadata || {}
  if (!isTvMetadata(meta)) return { error: 'not_tv' }
  if (session.status !== 'complete') return { error: 'not_complete' }
  const tier = isTier(meta.tier) ? meta.tier : null
  const billing = isBilling(meta.billing) ? meta.billing : null
  if (!tier || !billing) return { error: 'bad_metadata' }
  const subscriptionId = idOf(session.subscription)
  let status = tvStatusFromStripe(session.payment_status === 'paid' ? 'active' : 'incomplete')
  if (subscriptionId) {
    try {
      const sub = await stripe.subscriptions.retrieve(subscriptionId)
      status = tvStatusFromStripe(sub.status)
    } catch {
      // keep the session-based status
    }
  }
  const shipping = shippingFrom(session)
  const email = session.customer_details?.email || session.customer_email || meta.email || ''
  if (!email) return { error: 'no_email' }
  const saved = await upsertTvCheckout({
    checkoutSessionId: session.id,
    customerId: idOf(session.customer),
    subscriptionId,
    userId: meta.userId || null,
    doctorId: meta.doctorId || null,
    email,
    contactName: session.customer_details?.name || meta.contactName || null,
    isMember: meta.audience === 'member',
    tier,
    billing,
    screens: clampScreens(meta.screens),
    status,
    amountTotalCents: typeof session.amount_total === 'number' ? session.amount_total : null,
    shippingName: shipping.name,
    shippingAddress: shipping.address,
    practiceName: meta.practiceName || null,
    contactPhone: session.customer_details?.phone || null,
  })
  if ('error' in saved) return saved
  // Every office gets its own QR codes the moment it pays, so nobody has to press a button. Safe to repeat: codes that exist are kept.
  try {
    await mintOfficeCodes(saved.row)
  } catch (error) {
    console.error('[neurochiro-tv] QR codes not minted', error instanceof Error ? error.name : 'error')
  }
  await sendPaidEmails(saved.row)
  return { row: saved.row }
}

/** customer.subscription.updated / deleted for a NeuroChiro TV subscription. Never throws. */
export async function syncTvSubscription(subscription: Stripe.Subscription, deleted = false): Promise<void> {
  try {
    await setSubscriptionStatus(subscription.id, deleted ? 'canceled' : tvStatusFromStripe(subscription.status))
    // Reservations promise a full refund before the plan start. The refund button does it automatically and tags the
    // subscription; any other cancel before January 1, 2027 (portal, dashboard) tells Dr. Ray to refund by hand.
    if (deleted && isPrepayPeriod() && subscription.metadata?.prelaunch_refund !== '1') {
      await sendPrelaunchCancelNotice(subscription.id, null)
    }
  } catch (error) {
    console.error('[neurochiro-tv] status sync failed', error instanceof Error ? error.name : 'error')
  }
}

/** Is this subscription id a NeuroChiro TV subscription? Reads Stripe metadata. */
export async function subscriptionIsTv(subscriptionId: string | null | undefined): Promise<boolean> {
  if (!subscriptionId) return false
  try {
    const sub = await stripe.subscriptions.retrieve(subscriptionId)
    return isTvMetadata(sub.metadata)
  } catch {
    return false
  }
}

/**
 * Is this invoice for a NeuroChiro TV subscription? Reads the metadata Stripe copies onto the invoice
 * first (no API call), then falls back to the subscription itself. False on any doubt.
 */
export async function invoiceIsTv(invoice: unknown): Promise<boolean> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const inv = invoice as any
  if (!inv || typeof inv !== 'object') return false
  if (isTvMetadata(inv.parent?.subscription_details?.metadata)) return true
  if (isTvMetadata(inv.subscription_details?.metadata)) return true
  const nested = inv.parent?.subscription_details?.subscription
  const subscriptionId = idOf(nested) || idOf(inv.subscription)
  if (!subscriptionId) return false
  return subscriptionIsTv(subscriptionId)
}
