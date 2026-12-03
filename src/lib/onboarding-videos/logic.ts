import { CLAIM_STALE_MS, REQUIRED_PARTS, WATCHED_FRACTION } from './config.ts'

/** True when playback has reached the "watched" point. Needs a real duration so a loading video never counts. */
export function reachedWatchedPoint(currentTime: number, duration: number): boolean {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration)) return false
  if (duration < 5) return false
  return currentTime / duration >= WATCHED_FRACTION
}

export function allRequiredDone(completed: Iterable<number>, required: number[] = REQUIRED_PARTS): boolean {
  const have = new Set(completed)
  return required.every((part) => have.has(part))
}

export type EmailRow = {
  sent_at: string | null
  claimed_at: string | null
  skipped_reason: string | null
}

export type SendDecision =
  | { action: 'wait' }
  | { action: 'claim' }
  | { action: 'reclaim'; claimedAt: string | null }
  | { action: 'done' }
  | { action: 'in_progress' }

/**
 * What to do for one member, given how many parts they finished and the
 * existing send record (null when there is none).
 *
 * - Not all parts done: wait.
 * - No record: claim it and send.
 * - Sent or skipped: done, never send again.
 * - Claimed a moment ago: another request is sending right now, leave it.
 * - Claimed long ago, or released after a failed send: take it over and retry.
 */
export function sendDecision(input: {
  completed: Iterable<number>
  row: EmailRow | null
  now: number
  required?: number[]
}): SendDecision {
  if (!allRequiredDone(input.completed, input.required)) return { action: 'wait' }
  const row = input.row
  if (!row) return { action: 'claim' }
  if (row.sent_at || row.skipped_reason) return { action: 'done' }
  if (!row.claimed_at) return { action: 'reclaim', claimedAt: null }
  const claimedMs = Date.parse(row.claimed_at)
  if (!Number.isFinite(claimedMs)) return { action: 'reclaim', claimedAt: row.claimed_at }
  if (input.now - claimedMs < CLAIM_STALE_MS) return { action: 'in_progress' }
  return { action: 'reclaim', claimedAt: row.claimed_at }
}

const NOT_BOOKED = new Set(['', 'not_scheduled', 'not_booked'])

/** Same meaning the setup nudges use: any status other than empty, not_scheduled or not_booked is booked. */
export function interviewBooked(status: string | null | undefined): boolean {
  return !NOT_BOOKED.has((status || '').trim().toLowerCase())
}

/** If both interviews are already booked the email has nothing to offer, so it is skipped and recorded. */
export function bothBooked(spotlightStatus: string | null | undefined, liveStatus: string | null | undefined): boolean {
  return interviewBooked(spotlightStatus) && interviewBooked(liveStatus)
}
