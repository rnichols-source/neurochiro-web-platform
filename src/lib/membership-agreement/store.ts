import 'server-only'

import { createHash } from 'crypto'
import { createAdminClient } from '@/lib/supabase-admin'
import { AGREEMENT_VERSION, agreementPlainText, commitmentEndDate } from './text.ts'
import { signedRecordPlainText, type CleanSignInput } from './sign-input.ts'
import type { SignedRecord } from './copy.ts'

export type AgreementSource = 'application' | 'agreement_page' | 'upgrade'

export type StoredAgreement = SignedRecord & {
  userId: string | null
  doctorId: string | null
  applicationId: string | null
  currency: string
  commitmentMonths: number
  stripeCustomerId: string | null
  stripeCheckoutSessionId: string | null
  stripeSubscriptionId: string | null
  commitmentStartsAt: string | null
  commitmentEndsAt: string | null
  copyEmailedAt: string | null
}

// The generated Supabase types do not know this table until the migration is applied.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function table(): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (createAdminClient() as any).from('membership_agreements')
}

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

export function currentAgreementHash(): string {
  return sha256Hex(agreementPlainText())
}

export function signedPayloadHash(input: {
  value: CleanSignInput
  signedAt: string
  ip?: string | null
  userAgent?: string | null
}): string {
  return sha256Hex(signedRecordPlainText(input))
}

function fromRow(row: Record<string, unknown>): StoredAgreement {
  const s = (key: string) => (typeof row[key] === 'string' ? (row[key] as string) : null)
  return {
    id: String(row.id),
    agreementVersion: s('agreement_version') || '',
    agreementHash: s('agreement_hash') || '',
    fullName: s('full_name') || '',
    credentials: s('credentials'),
    practiceName: s('practice_name') || '',
    email: s('email') || '',
    phone: s('phone') || '',
    address: s('address') || '',
    city: s('city'),
    state: s('state'),
    postalCode: s('postal_code'),
    country: s('country') || 'US',
    website: s('website'),
    instagram: s('instagram'),
    licenseNumber: s('license_number'),
    licenseStates: s('license_states'),
    plan: row.plan === 'annual' ? 'annual' : 'monthly',
    priceLabel: s('price_label') || '',
    signedName: s('signed_name') || '',
    signatureMethod: row.signature_method === 'drawn' ? 'drawn' : 'typed',
    signatureImage: s('signature_image'),
    signedAt: s('signed_at') || new Date().toISOString(),
    ip: s('ip'),
    userAgent: s('user_agent'),
    agreed: row.agreed !== false,
    esignConsent: row.esign_consent !== false,
    initialRenewal: row.initial_renewal === true,
    initialLikeness: row.initial_likeness === true,
    initialLiability: row.initial_liability === true,
    signedPayloadHash: s('signed_payload_hash'),
    userId: s('user_id'),
    doctorId: s('doctor_id'),
    applicationId: s('application_id'),
    currency: s('currency') || 'USD',
    commitmentMonths: typeof row.commitment_months === 'number' ? row.commitment_months : 0,
    stripeCustomerId: s('stripe_customer_id'),
    stripeCheckoutSessionId: s('stripe_checkout_session_id'),
    stripeSubscriptionId: s('stripe_subscription_id'),
    commitmentStartsAt: s('commitment_starts_at'),
    commitmentEndsAt: s('commitment_ends_at'),
    copyEmailedAt: s('copy_emailed_at'),
  }
}

export async function recordSignature(input: {
  value: CleanSignInput
  source: AgreementSource
  userId?: string | null
  doctorId?: string | null
  applicationId?: string | null
  currency: string
  priceLabel: string
  ip?: string | null
  userAgent?: string | null
}): Promise<StoredAgreement | null> {
  const v = input.value
  const signedAt = new Date().toISOString()
  const payloadHash = signedPayloadHash({
    value: v,
    signedAt,
    ip: input.ip,
    userAgent: input.userAgent,
  })
  const { data, error } = await table()
    .insert({
      agreement_version: AGREEMENT_VERSION,
      agreement_hash: currentAgreementHash(),
      signed_payload_hash: payloadHash,
      source: input.source,
      user_id: input.userId || null,
      doctor_id: input.doctorId || null,
      application_id: input.applicationId || null,
      full_name: v.fullName,
      credentials: v.credentials || null,
      practice_name: v.practiceName,
      email: v.email,
      phone: v.phone,
      address: v.address,
      city: v.city || null,
      state: v.state || null,
      postal_code: v.postalCode || null,
      country: v.country || 'US',
      website: v.website || null,
      instagram: v.instagram || null,
      license_number: v.licenseNumber || null,
      license_states: v.licenseStates || null,
      plan: v.plan,
      currency: input.currency,
      price_label: input.priceLabel,
      commitment_months: v.commitmentMonths,
      signed_name: v.signedName,
      signature_method: v.signatureMethod,
      signature_image: v.signatureImage || null,
      agreed: true,
      esign_consent: true,
      initial_renewal: v.initialRenewal,
      initial_likeness: v.initialLikeness,
      initial_liability: v.initialLiability,
      signed_at: signedAt,
      ip: (input.ip || '').slice(0, 100) || null,
      user_agent: (input.userAgent || '').slice(0, 500) || null,
    })
    .select('*')
    .single()
  if (error || !data) {
    console.error('[membership-agreement] could not save signature', error?.code || 'no row')
    return null
  }
  if (input.doctorId) {
    // Feeds the existing onboarding checklist, which already reads this column.
    await createAdminClient().from('doctors').update({ agreement_signed_at: new Date().toISOString() } as never).eq('id', input.doctorId)
  }
  return fromRow(data)
}

export async function loadAgreement(id: string): Promise<StoredAgreement | null> {
  const { data } = await table().select('*').eq('id', id).maybeSingle()
  return data ? fromRow(data) : null
}

/** Latest signature on the current version for this application, or null. */
export async function currentAgreementForApplication(applicationId: string): Promise<StoredAgreement | null> {
  const { data } = await table()
    .select('*')
    .eq('application_id', applicationId)
    .eq('agreement_version', AGREEMENT_VERSION)
    .order('signed_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data ? fromRow(data) : null
}

export async function markCopyEmailed(id: string): Promise<void> {
  await table().update({ copy_emailed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', id)
}

/**
 * Ties a signature to the Stripe payment once it goes through, and starts the clock on a monthly commitment.
 * Safe to call more than once. The first start date wins.
 */
export async function linkAgreementToStripe(id: string, stripe: {
  customerId?: string | null
  checkoutSessionId?: string | null
  subscriptionId?: string | null
  startedAt?: Date | null
}): Promise<StoredAgreement | null> {
  const current = await loadAgreement(id)
  if (!current) return null
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (stripe.customerId && !current.stripeCustomerId) patch.stripe_customer_id = stripe.customerId
  if (stripe.checkoutSessionId && !current.stripeCheckoutSessionId) patch.stripe_checkout_session_id = stripe.checkoutSessionId
  if (stripe.subscriptionId && !current.stripeSubscriptionId) patch.stripe_subscription_id = stripe.subscriptionId
  if (!current.commitmentStartsAt && stripe.startedAt) {
    patch.commitment_starts_at = stripe.startedAt.toISOString()
    if (current.commitmentMonths > 0) {
      patch.commitment_ends_at = commitmentEndDate(stripe.startedAt, current.commitmentMonths).toISOString()
    }
  }
  const { data } = await table().update(patch).eq('id', id).select('*').maybeSingle()
  return data ? fromRow(data) : current
}

/** Signed agreement still inside its monthly commitment for this Stripe customer, or null. */
export async function openCommitmentForCustomer(customerId: string, now: Date = new Date()): Promise<StoredAgreement | null> {
  const { data } = await table()
    .select('*')
    .eq('stripe_customer_id', customerId)
    .gt('commitment_ends_at', now.toISOString())
    .order('commitment_ends_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data ? fromRow(data) : null
}

export async function listAgreements(limit = 100): Promise<StoredAgreement[]> {
  const { data, error } = await table()
    .select('*')
    .order('signed_at', { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 500))
  if (error || !data) {
    console.error('[membership-agreement] could not list signatures', error?.code || 'no rows')
    return []
  }
  return (data as Record<string, unknown>[]).map(fromRow)
}

