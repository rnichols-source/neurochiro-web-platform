import 'server-only'

import { headers } from 'next/headers'
import { validateSignInput } from './sign-input.ts'
import type { AgreementPlan } from './text.ts'
import { loadAgreementForRequest, recordSignature, requestByToken, type StoredAgreement } from './store.ts'
import { sendSignedCopy } from './send.ts'
import { looksLikeToken } from './tokens.ts'

async function requestMeta(): Promise<{ ip: string | null; userAgent: string | null }> {
  try {
    const h = await headers()
    const forwarded = h.get('x-forwarded-for') || ''
    const ip = forwarded.split(',')[0]?.trim() || h.get('x-real-ip') || null
    return { ip, userAgent: h.get('user-agent') }
  } catch {
    return { ip: null, userAgent: null }
  }
}

/**
 * Sign from a personal link: validate, store with the audit trail, email the signed copy to the member and Dr. Ray.
 * One signature per link. A second submit returns the first signature without emailing again.
 */
export async function signFromLink(input: {
  token: string
  raw: unknown
  plan: AgreementPlan
}): Promise<{ agreement: StoredAgreement; duplicate: boolean } | { error: string }> {
  if (!looksLikeToken(input.token)) return { error: 'This signing link is not valid.' }
  const request = await requestByToken(input.token)
  if (!request) return { error: 'This signing link is not valid. Ask us for a new one.' }
  if (request.signedAt || request.agreementId) {
    const existing = await loadAgreementForRequest(request.id)
    if (existing) return { agreement: existing, duplicate: true }
  }
  const source = input.raw && typeof input.raw === 'object' ? input.raw as Record<string, unknown> : {}
  const plan: AgreementPlan = request.plan || input.plan
  const parsed = validateSignInput({ ...source, plan })
  if (!parsed.ok) return { error: parsed.error }
  const meta = await requestMeta()
  const saved = await recordSignature({
    value: parsed.value,
    source: 'signing_link',
    requestId: request.id,
    userId: request.userId,
    doctorId: request.doctorId,
    currency: request.currency,
    priceLabel: request.priceLabel,
    ip: meta.ip,
    userAgent: meta.userAgent,
  })
  if (!saved) return { error: 'We could not save your signature. Please try again in a minute.' }
  if (!saved.duplicate) await sendSignedCopy(saved.agreement)
  return saved
}
