import 'server-only'

import { createHash } from 'crypto'
import { createAdminClient } from '@/lib/supabase-admin'
import { AGREEMENT_VERSION, agreementPlainText, type AgreementPlan } from './text.ts'
import { signedRecordPlainText, type CleanSignInput } from './sign-input.ts'
import { newSigningToken } from './tokens.ts'
import type { SignedRecord } from './copy.ts'

export type AgreementSource = 'signing_link' | 'admin'

export type StoredAgreement = SignedRecord & {
  requestId: string | null
  userId: string | null
  doctorId: string | null
  currency: string
  commitmentMonths: number
  copyEmailedAt: string | null
}

/** One personal signing link, for one paid member. */
export type SigningRequest = {
  id: string
  token: string
  doctorId: string | null
  userId: string | null
  email: string
  fullName: string
  practiceName: string
  phone: string
  plan: AgreementPlan | null
  currency: string
  priceLabel: string
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
  paidAt: string | null
  commitmentEndsAt: string | null
  sentAt: string | null
  lastSentAt: string | null
  sendCount: number
  viewedAt: string | null
  agreementId: string | null
  signedAt: string | null
  createdAt: string
}

// The generated Supabase types do not know these tables until the migration is applied.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function db(): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createAdminClient() as any
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const agreements = (): any => db().from('membership_agreements')
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const requests = (): any => db().from('membership_agreement_requests')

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

const str = (row: Record<string, unknown>, key: string): string | null => (typeof row[key] === 'string' ? (row[key] as string) : null)

function agreementFromRow(row: Record<string, unknown>): StoredAgreement {
  const s = (key: string) => str(row, key)
  return {
    id: String(row.id),
    requestId: s('request_id'),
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
    currency: s('currency') || 'USD',
    commitmentMonths: typeof row.commitment_months === 'number' ? row.commitment_months : 0,
    copyEmailedAt: s('copy_emailed_at'),
  }
}

export function requestFromRow(row: Record<string, unknown>): SigningRequest {
  const s = (key: string) => str(row, key)
  return {
    id: String(row.id),
    token: s('token') || '',
    doctorId: s('doctor_id'),
    userId: s('user_id'),
    email: s('email') || '',
    fullName: s('full_name') || '',
    practiceName: s('practice_name') || '',
    phone: s('phone') || '',
    plan: row.plan === 'annual' ? 'annual' : row.plan === 'monthly' ? 'monthly' : null,
    currency: s('currency') || 'USD',
    priceLabel: s('price_label') || '',
    stripeCustomerId: s('stripe_customer_id'),
    stripeSubscriptionId: s('stripe_subscription_id'),
    paidAt: s('paid_at'),
    commitmentEndsAt: s('commitment_ends_at'),
    sentAt: s('sent_at'),
    lastSentAt: s('last_sent_at'),
    sendCount: typeof row.send_count === 'number' ? row.send_count : 0,
    viewedAt: s('viewed_at'),
    agreementId: s('agreement_id'),
    signedAt: s('signed_at'),
    createdAt: s('created_at') || new Date().toISOString(),
  }
}

// ---------------------------------------------------------------------------
// Signed records
// ---------------------------------------------------------------------------

export async function loadAgreement(id: string): Promise<StoredAgreement | null> {
  const { data } = await agreements().select('*').eq('id', id).maybeSingle()
  return data ? agreementFromRow(data) : null
}

export async function loadAgreementForRequest(requestId: string): Promise<StoredAgreement | null> {
  const { data } = await agreements().select('*').eq('request_id', requestId).maybeSingle()
  return data ? agreementFromRow(data) : null
}

/** Saves one signature for one link. A second try on the same link returns the first signature. */
export async function recordSignature(input: {
  value: CleanSignInput
  source: AgreementSource
  requestId: string
  userId?: string | null
  doctorId?: string | null
  currency: string
  priceLabel: string
  ip?: string | null
  userAgent?: string | null
}): Promise<{ agreement: StoredAgreement; duplicate: boolean } | null> {
  const v = input.value
  const signedAt = new Date().toISOString()
  const payloadHash = signedPayloadHash({ value: v, signedAt, ip: input.ip, userAgent: input.userAgent })
  const { data, error } = await agreements()
    .insert({
      request_id: input.requestId,
      agreement_version: AGREEMENT_VERSION,
      agreement_hash: currentAgreementHash(),
      signed_payload_hash: payloadHash,
      source: input.source,
      user_id: input.userId || null,
      doctor_id: input.doctorId || null,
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
  if (error?.code === '23505') {
    const existing = await loadAgreementForRequest(input.requestId)
    return existing ? { agreement: existing, duplicate: true } : null
  }
  if (error || !data) {
    console.error('[membership-agreement] could not save signature', error?.code || 'no row')
    return null
  }
  const agreement = agreementFromRow(data)
  await requests()
    .update({ agreement_id: agreement.id, signed_at: agreement.signedAt, updated_at: new Date().toISOString() })
    .eq('id', input.requestId)
  if (input.doctorId) {
    // Feeds the existing onboarding checklist, which already reads this column.
    await createAdminClient().from('doctors').update({ agreement_signed_at: agreement.signedAt } as never).eq('id', input.doctorId)
  }
  return { agreement, duplicate: false }
}

export async function markCopyEmailed(id: string): Promise<void> {
  await agreements().update({ copy_emailed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', id)
}

export async function listAgreements(limit = 100): Promise<StoredAgreement[]> {
  const { data, error } = await agreements()
    .select('*')
    .order('signed_at', { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 500))
  if (error || !data) {
    console.error('[membership-agreement] could not list signatures', error?.code || 'no rows')
    return []
  }
  return (data as Record<string, unknown>[]).map(agreementFromRow)
}

// ---------------------------------------------------------------------------
// Signing links
// ---------------------------------------------------------------------------

export async function requestByToken(token: string): Promise<SigningRequest | null> {
  const { data } = await requests().select('*').eq('token', token).maybeSingle()
  return data ? requestFromRow(data) : null
}

export async function requestById(id: string): Promise<SigningRequest | null> {
  const { data } = await requests().select('*').eq('id', id).maybeSingle()
  return data ? requestFromRow(data) : null
}

export async function requestForDoctor(doctorId: string): Promise<SigningRequest | null> {
  const { data } = await requests().select('*').eq('doctor_id', doctorId).maybeSingle()
  return data ? requestFromRow(data) : null
}

export type RequestFields = {
  doctorId: string | null
  userId?: string | null
  email: string
  fullName?: string
  practiceName?: string
  phone?: string
  plan?: AgreementPlan | null
  currency?: string
  priceLabel?: string
  stripeCustomerId?: string | null
  stripeSubscriptionId?: string | null
  paidAt?: string | null
  commitmentEndsAt?: string | null
}

/**
 * One link per member. Creates the row with a fresh token the first time, and fills in blanks on later calls.
 * The token never changes unless an admin rotates it.
 */
export async function ensureRequest(input: RequestFields): Promise<SigningRequest | null> {
  const existing = input.doctorId ? await requestForDoctor(input.doctorId) : null
  if (existing) {
    const patch: Record<string, unknown> = {}
    const fill = (column: string, current: unknown, next: unknown) => {
      if ((current === null || current === undefined || current === '') && next) patch[column] = next
    }
    fill('user_id', existing.userId, input.userId)
    fill('full_name', existing.fullName, input.fullName)
    fill('practice_name', existing.practiceName, input.practiceName)
    fill('phone', existing.phone, input.phone)
    fill('plan', existing.plan, input.plan)
    fill('price_label', existing.priceLabel, input.priceLabel)
    fill('stripe_customer_id', existing.stripeCustomerId, input.stripeCustomerId)
    fill('stripe_subscription_id', existing.stripeSubscriptionId, input.stripeSubscriptionId)
    fill('paid_at', existing.paidAt, input.paidAt)
    fill('commitment_ends_at', existing.commitmentEndsAt, input.commitmentEndsAt)
    if (input.email && input.email !== existing.email && !existing.signedAt) patch.email = input.email
    if (Object.keys(patch).length === 0) return existing
    patch.updated_at = new Date().toISOString()
    const { data } = await requests().update(patch).eq('id', existing.id).select('*').maybeSingle()
    return data ? requestFromRow(data) : existing
  }
  const { data, error } = await requests()
    .insert({
      token: newSigningToken(),
      doctor_id: input.doctorId,
      user_id: input.userId || null,
      email: input.email,
      full_name: input.fullName || null,
      practice_name: input.practiceName || null,
      phone: input.phone || null,
      plan: input.plan || null,
      currency: input.currency || 'USD',
      price_label: input.priceLabel || null,
      stripe_customer_id: input.stripeCustomerId || null,
      stripe_subscription_id: input.stripeSubscriptionId || null,
      paid_at: input.paidAt || null,
      commitment_ends_at: input.commitmentEndsAt || null,
    })
    .select('*')
    .single()
  if (error?.code === '23505' && input.doctorId) return requestForDoctor(input.doctorId)
  if (error || !data) {
    console.error('[membership-agreement] could not create signing link', error?.code || 'no row')
    return null
  }
  return requestFromRow(data)
}

export async function markViewed(id: string): Promise<void> {
  await requests().update({ viewed_at: new Date().toISOString() }).eq('id', id).is('viewed_at', null)
}

/** Records that the link was handed over (copied for the welcome email) or emailed. First time sets the sent date. */
export async function markSent(id: string, how: 'copied' | 'emailed'): Promise<SigningRequest | null> {
  const current = await requestById(id)
  if (!current) return null
  const now = new Date().toISOString()
  const patch: Record<string, unknown> = { last_sent_at: now, updated_at: now }
  if (!current.sentAt) patch.sent_at = now
  if (how === 'emailed') patch.send_count = current.sendCount + 1
  const { data } = await requests().update(patch).eq('id', id).select('*').maybeSingle()
  return data ? requestFromRow(data) : current
}

/** Gives a member a new token. The old link stops working. Only for an unsigned request. */
export async function rotateToken(id: string): Promise<SigningRequest | null> {
  const current = await requestById(id)
  if (!current || current.signedAt) return current
  const { data } = await requests()
    .update({ token: newSigningToken(), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle()
  return data ? requestFromRow(data) : current
}

export async function listRequests(): Promise<SigningRequest[]> {
  const { data, error } = await requests().select('*').order('created_at', { ascending: false }).limit(1000)
  if (error || !data) {
    if (error) console.error('[membership-agreement] could not list signing links', error.code || 'error')
    return []
  }
  return (data as Record<string, unknown>[]).map(requestFromRow)
}
