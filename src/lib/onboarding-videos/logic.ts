import { toE164 } from '../sms/phone.ts'
import { CLAIM_STALE_MS, REQUIRED_PARTS, WATCHED_FRACTION } from './config.ts'

/** True when playback has reached the "watched" point. Needs a real duration so a loading video never counts. */
export function reachedWatchedPoint(currentTime: number, duration: number): boolean {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration)) return false
  if (duration < 5) return false
  return currentTime / duration >= WATCHED_FRACTION
}

export type VimeoProgressMessage =
  | { event: 'timeupdate'; seconds: number; duration: number }
  | { event: 'ended' }

/** Read a timeupdate or ended event from the Vimeo iframe postMessage payload. */
export function vimeoProgressFromMessage(data: unknown): VimeoProgressMessage | null {
  let parsed: unknown = data
  if (typeof data === 'string') {
    try { parsed = JSON.parse(data) } catch { return null }
  }
  if (!parsed || typeof parsed !== 'object') return null
  const event = 'event' in parsed ? (parsed as { event?: unknown }).event : null
  if (event === 'ended') return { event: 'ended' }
  if (event !== 'timeupdate') return null
  const inner = 'data' in parsed ? (parsed as { data?: unknown }).data : null
  if (!inner || typeof inner !== 'object') return null
  const seconds = Number((inner as { seconds?: unknown }).seconds)
  const duration = Number((inner as { duration?: unknown }).duration)
  if (!Number.isFinite(seconds) || !Number.isFinite(duration)) return null
  return { event: 'timeupdate', seconds, duration }
}

/** Read a numeric method reply such as getCurrentTime or getDuration. */
export function vimeoMethodReply(data: unknown): { method: string; value: number } | null {
  let parsed: unknown = data
  if (typeof data === 'string') {
    try { parsed = JSON.parse(data) } catch { return null }
  }
  if (!parsed || typeof parsed !== 'object') return null
  const method = 'method' in parsed ? (parsed as { method?: unknown }).method : null
  const value = 'value' in parsed ? (parsed as { value?: unknown }).value : null
  if (typeof method !== 'string' || !method) return null
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return { method, value }
}

export function allRequiredDone(completed: Iterable<number>, required: number[] = REQUIRED_PARTS): boolean {
  const have = new Set(completed)
  return required.every((part) => have.has(part))
}

export type ChannelRow = {
  sent_at: string | null
  claimed_at: string | null
  skipped_reason: string | null
}

export type EmailRow = ChannelRow

export type TextRow = {
  sms_sent_at: string | null
  sms_claimed_at: string | null
  sms_skipped_reason: string | null
}

export type SendDecision =
  | { action: 'wait' }
  | { action: 'claim' }
  | { action: 'reclaim'; claimedAt: string | null }
  | { action: 'done' }
  | { action: 'in_progress' }

/**
 * What to do for one channel (email or text), given how many parts they finished
 * and that channel's send record (null when there is no row yet).
 *
 * - Not all parts done: wait.
 * - No record: claim it and send.
 * - Sent or skipped: done, never send again.
 * - Claimed a moment ago: another request is sending right now, leave it.
 * - Claimed long ago, or released after a failed send: take it over and retry.
 */
export function channelDecision(input: {
  completed: Iterable<number>
  row: ChannelRow | null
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

export function sendDecision(input: {
  completed: Iterable<number>
  row: EmailRow | null
  now: number
  required?: number[]
}): SendDecision {
  return channelDecision(input)
}

export function textDecision(input: {
  completed: Iterable<number>
  row: TextRow | null
  now: number
  required?: number[]
}): SendDecision {
  const row = input.row
    ? { sent_at: input.row.sms_sent_at, claimed_at: input.row.sms_claimed_at, skipped_reason: input.row.sms_skipped_reason }
    : null
  return channelDecision({ completed: input.completed, row, now: input.now, required: input.required })
}

const NOT_BOOKED = new Set(['', 'not_scheduled', 'not_booked'])

/** Same meaning the setup nudges use: any status other than empty, not_scheduled or not_booked is booked. */
export function interviewBooked(status: string | null | undefined): boolean {
  return !NOT_BOOKED.has((status || '').trim().toLowerCase())
}

/** If both interviews are already booked the email and text have nothing to offer, so they are skipped. */
export function bothBooked(spotlightStatus: string | null | undefined, liveStatus: string | null | undefined): boolean {
  return interviewBooked(spotlightStatus) && interviewBooked(liveStatus)
}

/**
 * First US or Canadian mobile from the doctor's text-alert list, only when
 * text alerts are on and they consented. Never looks at the public profile
 * office number. Callers must pass lead_alert_phones only.
 */
export function pickConsentedMobile(input: {
  leadAlertPhones: unknown
  smsAlertsEnabled: boolean | null | undefined
  smsAlertsConsentAt: string | null | undefined
}): string | null {
  if (input.smsAlertsEnabled !== true || !input.smsAlertsConsentAt) return null
  const list = Array.isArray(input.leadAlertPhones) ? input.leadAlertPhones : []
  for (const value of list) {
    if (typeof value !== 'string') continue
    const e164 = toE164(value)
    if (e164) return e164
  }
  return null
}
