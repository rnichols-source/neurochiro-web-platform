/**
 * Switches for the NeuroChiro TV sales page. Pure, no server imports, so the page,
 * the pricing card and the checkout action can all read the same answer.
 *
 * Guarantee: OFF until Raymond picks one. Set NEUROCHIRO_TV_GUARANTEE to
 * `trial` or `money_back` to turn it on. Anything else means off.
 *
 * Testimonials: the section stays hidden until a real, approved quote is added to
 * TV_TESTIMONIALS. Never add a quote a practice did not send us in writing.
 */

export type GuaranteeMode = 'off' | 'trial' | 'money_back'

export const TV_TRIAL_DAYS = 14
export const TV_MONEY_BACK_DAYS = 30

export function guaranteeMode(env: Record<string, string | undefined> = process.env): GuaranteeMode {
  const raw = (env.NEUROCHIRO_TV_GUARANTEE || '').trim().toLowerCase()
  if (raw === 'trial' || raw === 'money_back') return raw
  return 'off'
}

/** Days of free plan time before the first charge. 0 unless the trial is on. */
export function trialDays(mode: GuaranteeMode): number {
  return mode === 'trial' ? TV_TRIAL_DAYS : 0
}

export type GuaranteeCopy = { title: string; body: string; short: string }

export function guaranteeCopy(mode: GuaranteeMode): GuaranteeCopy | null {
  if (mode === 'trial') {
    return {
      title: `Try it free for ${TV_TRIAL_DAYS} days`,
      body: `Your plan starts with ${TV_TRIAL_DAYS} days on us. Cancel any time before day ${TV_TRIAL_DAYS} from your billing page and the plan fee is never charged. One-time items, like the player box on a monthly plan, are charged at checkout.`,
      short: `${TV_TRIAL_DAYS} days free, cancel any time`,
    }
  }
  if (mode === 'money_back') {
    return {
      title: `${TV_MONEY_BACK_DAYS}-day money-back promise`,
      body: `If NeuroChiro TV is not right for your office, tell us within ${TV_MONEY_BACK_DAYS} days of your first payment and we will refund the plan fee. Return the player box and we refund that too.`,
      short: `${TV_MONEY_BACK_DAYS}-day money-back promise`,
    }
  }
  return null
}

export type Testimonial = {
  quote: string
  name: string
  practice: string
  city?: string
  /** YYYY-MM-DD the practice approved this exact wording in writing. */
  approvedOn: string
}

/** Empty on purpose. See the note at the top of this file. */
export const TV_TESTIMONIALS: Testimonial[] = []

const BLOCKED = /[\u2013\u2014]|\bcure[sd]?\b|\bdrop (your )?meds?\b|alignlife/i

export function visibleTestimonials(list: Testimonial[] = TV_TESTIMONIALS): Testimonial[] {
  return list.filter(
    (t) =>
      t.quote.trim().length >= 20 &&
      t.name.trim().length > 0 &&
      t.practice.trim().length > 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(t.approvedOn) &&
      !BLOCKED.test(`${t.quote} ${t.name} ${t.practice}`),
  )
}

/** January preview shown in the demo slot. Set src to null to show the placeholder card. */
export const TV_DEMO = {
  src: '/tv/demo/january-preview.mp4' as string | null,
  poster: '/tv/demo/january-preview.jpg',
  caption: 'A 10 second look at January: a New Year welcome, an adjustment explained, and a nervous system quiz.',
}
