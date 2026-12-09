/**
 * NeuroChiro TV founding offer. Pure: safe in client code, server code and node tests.
 *
 * The first 50 offices (Basic and Custom together) who are NeuroChiro members lock in the founding monthly price.
 * The offer closes at 50 offices or at the end of January 31, 2027 (Eastern time), whichever comes first. After that,
 * members pay the regular member price. NeuroChiro TV launches January 1, 2027.
 */

export const TV_FOUNDING_CAP = 50
export const TV_LAUNCH_LABEL = 'January 1, 2027'
/** End of Jan 31, 2027 in New York (EST, UTC-5) is the start of Feb 1 at 05:00 UTC. */
export const TV_FOUNDING_CLOSES_AT = '2027-02-01T05:00:00.000Z'
export const TV_FOUNDING_CLOSES_LABEL = 'January 31, 2027'

export type FoundingState = {
  cap: number
  /** Founding offices counted so far, including checkouts that are open right now. null when the count could not be read. */
  taken: number | null
  spotsLeft: number | null
  /** Members get the founding price right now. Fails closed: false when the count is unknown. */
  open: boolean
  reason: 'open' | 'full' | 'ended' | 'unknown'
}

export function foundingState(taken: number | null, now: Date = new Date(), cap = TV_FOUNDING_CAP): FoundingState {
  if (now.getTime() >= Date.parse(TV_FOUNDING_CLOSES_AT)) return { cap, taken, spotsLeft: taken === null ? null : Math.max(0, cap - taken), open: false, reason: 'ended' }
  if (taken === null) return { cap, taken, spotsLeft: null, open: false, reason: 'unknown' }
  const spotsLeft = Math.max(0, cap - taken)
  return { cap, taken, spotsLeft, open: spotsLeft > 0, reason: spotsLeft > 0 ? 'open' : 'full' }
}

/** The line shown above the plans. */
export function foundingCounterCopy(state: FoundingState): string {
  switch (state.reason) {
    case 'open':
      return `${state.spotsLeft} of ${state.cap} founding spots left`
    case 'full':
      return `All ${state.cap} founding spots are taken`
    case 'ended':
      return 'The founding offer has ended'
    default:
      return `Founding offer: first ${state.cap} offices`
  }
}

export const TV_FOUNDING_RULES = `Founding spots are for NeuroChiro members, Basic and Custom together. The first ${TV_FOUNDING_CAP} offices lock in the founding price, monthly or annual, for as long as the plan stays active. The offer closes at ${TV_FOUNDING_CAP} offices or on ${TV_FOUNDING_CLOSES_LABEL}, whichever comes first, and then members pay the regular member price.`

export const TV_SWITCH_COPY = 'Not a member yet? Join NeuroChiro within 90 days of starting NeuroChiro TV and your plan moves to the founding member price for your plan.'
