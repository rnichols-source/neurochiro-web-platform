/**
 * When NeuroChiro TV checkout opens. Pure: safe in client code, server code and node tests.
 *
 * Checkout is open now (Dec 8, 2026): before January 1, 2027 it is a prepay reservation (see prepay.ts), and the
 * plan term starts January 1, 2027. TV_CHECKOUT_OPENS_AT_DEFAULT is in the past on purpose.
 * Emergency pause only: setting NEUROCHIRO_TV_CHECKOUT_OPENS_AT to a future ISO timestamp (or a YYYY-MM-DD date,
 * read as midnight Eastern that day) locks checkout until then. Leave it unset in Vercel.
 */

export const TV_CHECKOUT_OPENS_ENV = 'NEUROCHIRO_TV_CHECKOUT_OPENS_AT'
/** December 8, 2026, 00:00 America/New_York: reservations are open. */
export const TV_CHECKOUT_OPENS_AT_DEFAULT = '2026-12-08T05:00:00.000Z'
/** Shown only if checkout is paused with the env var. */
export const TV_CHECKOUT_CLOSED_MESSAGE = 'Checkout is paused for a moment. Try again soon, or email drray@neurochirodirectory.com to reserve.'

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/** Midnight in America/New_York for a YYYY-MM-DD calendar date. */
export function midnightEastern(ymd: string): Date {
  const utcGuess = Date.parse(`${ymd}T05:00:00.000Z`)
  if (!Number.isFinite(utcGuess)) return new Date(Number.NaN)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(utcGuess))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  const local = `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}Z`
  const desired = `${ymd}T00:00:00Z`
  return new Date(utcGuess - (Date.parse(local) - Date.parse(desired)))
}

export function resolveCheckoutOpensAt(env: Record<string, string | undefined> = process.env): Date {
  const raw = env[TV_CHECKOUT_OPENS_ENV]?.trim()
  if (raw) {
    if (DATE_ONLY.test(raw)) {
      const mid = midnightEastern(raw)
      if (!Number.isNaN(mid.getTime())) return mid
    } else {
      const parsed = Date.parse(raw)
      if (Number.isFinite(parsed)) return new Date(parsed)
    }
  }
  return new Date(TV_CHECKOUT_OPENS_AT_DEFAULT)
}

export function checkoutIsOpen(now: Date = new Date(), env: Record<string, string | undefined> = process.env): boolean {
  return now.getTime() >= resolveCheckoutOpensAt(env).getTime()
}

export function checkoutClosedMessage(): string {
  return TV_CHECKOUT_CLOSED_MESSAGE
}

/** Shown when a visitor picks Member pricing but no active membership can be confirmed (signed-in account or typed email). */
export const TV_MEMBER_UNVERIFIED_MESSAGE = 'We could not confirm a NeuroChiro membership. Sign in to your NeuroChiro account, or use the email on your membership.'
