import 'server-only'

import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { agreementIdFromReference } from './links.ts'
import { currentAgreementForApplication, linkAgreementToStripe, openCommitmentForCustomer, type StoredAgreement } from './store.ts'
import { commitmentState, subscriptionCommitmentMetadata, type CommitmentState } from './commitment.ts'

function idOf(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value && typeof (value as { id: unknown }).id === 'string') return (value as { id: string }).id
  return null
}

async function stampSubscription(subscriptionId: string, agreement: StoredAgreement): Promise<void> {
  await stripe.subscriptions.update(subscriptionId, {
    metadata: subscriptionCommitmentMetadata({
      agreementId: agreement.id,
      agreementVersion: agreement.agreementVersion,
      commitmentMonths: agreement.commitmentMonths,
      commitmentEndsAt: agreement.commitmentEndsAt,
    }),
  })
}

/**
 * checkout.session.completed: if the session carries a signed agreement (Payment Link client_reference_id
 * "agr_<id>" or metadata.agreementId from our own Checkout Session), link the payment to it and start the
 * monthly commitment. Never throws, so the rest of the webhook still runs.
 */
export async function linkAgreementFromCheckout(session: Stripe.Checkout.Session): Promise<void> {
  try {
    const agreementId = agreementIdFromReference(session.client_reference_id) || agreementIdFromReference(`agr_${session.metadata?.agreementId || ''}`)
    if (!agreementId) return
    const subscriptionId = idOf(session.subscription)
    let startedAt = new Date((session.created || Math.floor(Date.now() / 1000)) * 1000)
    if (subscriptionId) {
      const sub = await stripe.subscriptions.retrieve(subscriptionId)
      if (sub.start_date) startedAt = new Date(sub.start_date * 1000)
    }
    const linked = await linkAgreementToStripe(agreementId, {
      customerId: idOf(session.customer),
      checkoutSessionId: session.id,
      subscriptionId,
      startedAt,
    })
    if (linked && subscriptionId) await stampSubscription(subscriptionId, linked)
  } catch (error) {
    console.error('[membership-agreement] could not link checkout', error instanceof Error ? error.name : 'error')
  }
}

/** Metadata to add when an approved application's subscription is created. Empty when there is no signature. */
export async function agreementMetadataForApplication(applicationId: string): Promise<Record<string, string>> {
  try {
    const agreement = applicationId ? await currentAgreementForApplication(applicationId) : null
    if (!agreement) return {}
    return { agreement_id: agreement.id, agreement_version: agreement.agreementVersion, commitment_months: String(agreement.commitmentMonths) }
  } catch {
    return {}
  }
}

/** After an application's subscription is charged: link the agreement and write the commitment end date onto the subscription. */
export async function linkAgreementToSubscription(sub: Stripe.Subscription): Promise<void> {
  try {
    const agreementId = sub.metadata?.agreement_id
    if (!agreementId) return
    const linked = await linkAgreementToStripe(agreementId, {
      customerId: idOf(sub.customer),
      subscriptionId: sub.id,
      startedAt: new Date((sub.start_date || Math.floor(Date.now() / 1000)) * 1000),
    })
    if (linked) await stampSubscription(sub.id, linked)
  } catch (error) {
    console.error('[membership-agreement] could not link subscription', error instanceof Error ? error.name : 'error')
  }
}

/**
 * Is this customer inside a monthly commitment? Checks the agreement table first, then the active
 * subscriptions' metadata, so it still works if one of the two is missing.
 */
export async function commitmentForCustomer(customerId: string, now: Date = new Date()): Promise<CommitmentState> {
  try {
    const row = await openCommitmentForCustomer(customerId, now)
    if (row?.commitmentEndsAt) return commitmentState(row.commitmentEndsAt, now)
  } catch {
    // Table may not exist yet. Fall through to Stripe.
  }
  try {
    const subs = await stripe.subscriptions.list({ customer: customerId, status: 'active', limit: 10 })
    let latest: string | null = null
    for (const sub of subs.data) {
      const end = sub.metadata?.commitment_ends_at
      if (end && (!latest || end > latest)) latest = end
    }
    return commitmentState(latest, now)
  } catch {
    return { inCommitment: false, endsAt: null }
  }
}
