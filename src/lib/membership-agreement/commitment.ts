/** Pure helpers for the monthly commitment, shared by the billing page, the portal route, and tests. */

export type CommitmentState = { inCommitment: boolean; endsAt: string | null }

/** Reads commitment_ends_at from Stripe subscription metadata or the agreement row. */
export function commitmentState(endsAt: string | null | undefined, now: Date = new Date()): CommitmentState {
  if (!endsAt) return { inCommitment: false, endsAt: null }
  const end = new Date(endsAt)
  if (Number.isNaN(end.getTime())) return { inCommitment: false, endsAt: null }
  return { inCommitment: end.getTime() > now.getTime(), endsAt: end.toISOString() }
}

/** "June 2, 2027" in Eastern time. */
export function commitmentEndLabel(endsAt: string): string {
  return new Date(endsAt).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' })
}

export function commitmentNotice(endsAt: string): string {
  return `Your 6-month commitment ends ${commitmentEndLabel(endsAt)}. After that you can cancel here any time. Questions before then? Email support@neurochirodirectory.com.`
}

/** Metadata written onto the Stripe subscription so the commitment travels with it. */
export function subscriptionCommitmentMetadata(input: {
  agreementId: string
  agreementVersion: string
  commitmentMonths: number
  commitmentEndsAt: string | null
}): Record<string, string> {
  return {
    agreement_id: input.agreementId,
    agreement_version: input.agreementVersion,
    commitment_months: String(input.commitmentMonths),
    commitment_ends_at: input.commitmentEndsAt || '',
  }
}

/** 12 x 199 - 1,990 = 398, shown as "about $400". */
export function aboutSavings(monthly: number, annual: number): string {
  const rounded = Math.round((monthly * 12 - annual) / 100) * 100
  return `about $${rounded.toLocaleString('en-US')}`
}

/** "$199/mo, 6-month commitment, or $1,990/yr, save about $400." */
export function membershipPriceLine(plan: { monthly: number; annual: number; perMonth: string; perYear: string }): string {
  return `${plan.perMonth}, 6-month commitment, or ${plan.perYear}, save ${aboutSavings(plan.monthly, plan.annual)}.`
}
