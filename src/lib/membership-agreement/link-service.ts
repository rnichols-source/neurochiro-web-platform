import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { ensureRequest, markSent, rotateToken, type SigningRequest } from './store.ts'
import { subscriptionFacts } from './stripe-link.ts'
import { signingUrl, siteBase } from './tokens.ts'

export type SigningLink = { request: SigningRequest; url: string }

const DOCTOR_COLUMNS = 'id, user_id, first_name, last_name, clinic_name, email, phone, paid_at, stripe_customer_id, stripe_subscription_id'

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * The personal signing link for one member. Creates it the first time, then always returns the same link.
 * Prefills the form from the doctors row and the member's Stripe subscription (plan, price, commitment date).
 * This is the helper the onboarding process uses: call it, paste the link into the welcome email.
 */
export async function signingLinkForDoctor(doctorId: string): Promise<SigningLink | { error: string }> {
  const { data: doctor } = await createAdminClient().from('doctors').select(DOCTOR_COLUMNS).eq('id', doctorId).maybeSingle()
  if (!doctor) return { error: 'Member not found.' }
  const row = doctor as unknown as Record<string, unknown>
  const email = text(row.email)
  if (!email.includes('@')) return { error: 'This member has no email on file.' }
  const facts = await subscriptionFacts({
    subscriptionId: text(row.stripe_subscription_id) || null,
    customerId: text(row.stripe_customer_id) || null,
  })
  const request = await ensureRequest({
    doctorId: String(row.id),
    userId: text(row.user_id) || null,
    email,
    fullName: [text(row.first_name), text(row.last_name)].filter(Boolean).join(' '),
    practiceName: text(row.clinic_name),
    phone: text(row.phone),
    plan: facts?.plan || null,
    currency: facts?.currency || 'USD',
    priceLabel: facts?.priceLabel || '',
    stripeCustomerId: facts?.customerId || text(row.stripe_customer_id) || null,
    stripeSubscriptionId: facts?.subscriptionId || text(row.stripe_subscription_id) || null,
    paidAt: text(row.paid_at) || null,
    commitmentEndsAt: facts?.commitmentEndsAt || null,
  })
  if (!request) return { error: 'Could not create the signing link. The agreement tables may not be set up yet.' }
  return { request, url: signingUrl(request.token, siteBase()) }
}

/** Same, looked up by the member's email address. */
export async function signingLinkForEmail(email: string): Promise<SigningLink | { error: string }> {
  const clean = email.trim().toLowerCase()
  if (!clean.includes('@')) return { error: 'Enter an email address.' }
  const { data } = await createAdminClient().from('doctors').select('id').ilike('email', clean).limit(2)
  const rows = (data || []) as Array<{ id: string }>
  if (rows.length === 0) return { error: 'No member with that email.' }
  if (rows.length > 1) return { error: 'More than one member has that email. Use the member id.' }
  return signingLinkForDoctor(rows[0].id)
}

/** Admin copied the link to paste into an email: stamp the sent date the first time. */
export async function copiedLinkForDoctor(doctorId: string): Promise<SigningLink | { error: string }> {
  const link = await signingLinkForDoctor(doctorId)
  if ('error' in link) return link
  const request = await markSent(link.request.id, 'copied')
  return { request: request || link.request, url: link.url }
}

/** Replaces an unsigned member's link with a new one. The old link stops working. */
export async function replaceLinkForDoctor(doctorId: string): Promise<SigningLink | { error: string }> {
  const link = await signingLinkForDoctor(doctorId)
  if ('error' in link) return link
  if (link.request.signedAt) return { error: 'This member already signed.' }
  const rotated = await rotateToken(link.request.id)
  if (!rotated) return { error: 'Could not replace the link.' }
  return { request: rotated, url: signingUrl(rotated.token, siteBase()) }
}
