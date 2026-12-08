import { COMMITMENT_MONTHS, commitmentEndDate } from './text.ts'

/**
 * Metadata to write onto a Stripe subscription when it starts, or null when nothing should change.
 *
 * The 6-month commitment belongs to monthly plans only and counts from the subscription start date,
 * never from the day the member signs. A subscription that already carries commitment_ends_at is left
 * alone, and commitment_months = 0 is an explicit opt-out (for example a comped or custom deal).
 */
export function commitmentMetadataForSubscription(sub: {
  interval: string | null | undefined
  startDate: number | null | undefined
  metadata?: Record<string, string> | null
}): Record<string, string> | null {
  if (sub.interval !== 'month') return null
  const existing = sub.metadata || {}
  if (existing.commitment_ends_at) return null
  if (existing.commitment_months === '0') return null
  if (!sub.startDate) return null
  const start = new Date(sub.startDate * 1000)
  return {
    commitment_months: String(COMMITMENT_MONTHS),
    commitment_starts_at: start.toISOString(),
    commitment_ends_at: commitmentEndDate(start, COMMITMENT_MONTHS).toISOString(),
  }
}
