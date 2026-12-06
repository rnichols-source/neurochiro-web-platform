/**
 * Switches and content for the NeuroChiro TV sales page. Pure, no server imports.
 *
 * There is no free trial and no guarantee switch. (An older NEUROCHIRO_TV_GUARANTEE env var is ignored.)
 *
 * Testimonials: the section stays hidden until a real, approved quote is added to
 * TV_TESTIMONIALS. Never add a quote a practice did not send us in writing.
 */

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

/**
 * Demo slot. The default is Dr. Andrew Burd's Foundry custom loop plus principle frames. Dr. Burd has not approved
 * public use of his logo or name yet, so the January demo files are kept in public/tv/demo and public/tv/jan.
 * To swap back, set DEMO_SET to 'january'.
 */
export type DemoSet = 'foundry' | 'january'
export const DEMO_SET: DemoSet = 'foundry'

const DEMOS = {
  foundry: {
    src: '/tv/demo/foundry-preview.mp4' as string | null,
    poster: '/tv/demo/foundry-preview.jpg',
    caption: 'A short look at a Custom loop: a branded welcome with the office QR, social and review codes, hours and booking, and two of the 33 principles.',
  },
  january: {
    src: '/tv/demo/january-preview.mp4' as string | null,
    poster: '/tv/demo/january-preview.jpg',
    caption: 'A 10 second look at January: a New Year welcome, an adjustment explained, and a nervous system quiz.',
  },
} as const

export const TV_DEMO = DEMOS[DEMO_SET]
