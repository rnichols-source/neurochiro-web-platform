import 'server-only'

import { headers } from 'next/headers'
import { validateSignInput } from './sign-input.ts'
import { AGREEMENT_VERSION, type AgreementPlan } from './text.ts'
import { loadAgreement, recordSignature, type AgreementSource, type StoredAgreement } from './store.ts'
import { sendSignedCopy } from './send.ts'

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

/** Validates, stores, and emails the signed copy. Returns the stored agreement or a message to show. */
export async function signAgreement(input: {
  raw: unknown
  plan: AgreementPlan
  source: AgreementSource
  currency: string
  priceLabel: string
  userId?: string | null
  doctorId?: string | null
  applicationId?: string | null
}): Promise<{ agreement: StoredAgreement } | { error: string }> {
  const source = input.raw && typeof input.raw === 'object' ? input.raw as Record<string, unknown> : {}
  const parsed = validateSignInput({ ...source, plan: input.plan })
  if (!parsed.ok) return { error: parsed.error }
  const meta = await requestMeta()
  const agreement = await recordSignature({
    value: parsed.value,
    source: input.source,
    userId: input.userId,
    doctorId: input.doctorId,
    applicationId: input.applicationId,
    currency: input.currency,
    priceLabel: input.priceLabel,
    ip: meta.ip,
    userAgent: meta.userAgent,
  })
  if (!agreement) return { error: 'We could not save your signature. Please try again in a minute.' }
  await sendSignedCopy(agreement)
  return { agreement }
}

/** A signature this application already made on the current version for the same plan, so going back does not re-sign. */
export async function reusableAgreement(id: string | undefined, match: { applicationId: string; plan: AgreementPlan }): Promise<StoredAgreement | null> {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null
  const agreement = await loadAgreement(id)
  if (!agreement) return null
  if (agreement.applicationId !== match.applicationId) return null
  if (agreement.plan !== match.plan) return null
  if (agreement.agreementVersion !== AGREEMENT_VERSION) return null
  return agreement
}
