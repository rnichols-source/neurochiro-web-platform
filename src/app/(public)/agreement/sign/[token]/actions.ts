'use server'

import { signFromLink } from '@/lib/membership-agreement/sign'
import type { AgreementPlan } from '@/lib/membership-agreement/text'

export type SubmitResult = { ok: true; signedAt: string; email: string } | { ok: false; error: string }

/** Submit the filled-in agreement from a personal signing link. The link token is the only credential. */
export async function submitSignature(input: { token: string; plan: AgreementPlan; agreement: unknown }): Promise<SubmitResult> {
  const plan: AgreementPlan = input.plan === 'annual' ? 'annual' : 'monthly'
  const result = await signFromLink({ token: String(input.token || ''), raw: input.agreement, plan })
  if ('error' in result) return { ok: false, error: result.error }
  return { ok: true, signedAt: result.agreement.signedAt, email: result.agreement.email }
}
