/**
 * Switches and content for the NeuroChiro TV sales page. Pure, no server imports.
 *
 * There is no free trial and no guarantee switch. (An older NEUROCHIRO_TV_GUARANTEE env var is ignored.)
 *
 * Testimonials: the section stays hidden until a real, approved quote is added to
 * TV_TESTIMONIALS. Never add a quote a practice did not send us in writing.
 *
 * SHOW_BURD_BRANDING: Custom examples use Dr. Andrew Burd's Foundry loop (logo, name, hours, reviews).
 * Default true on this preview. Turn it off before merge until Dr. Burd OKs public use.
 * When off, Custom falls back to unbranded principle frames (no office identity).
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

export type DemoSet = 'foundry' | 'january'
/** Kept so the January demo files stay a one-line swap. The page now splits Basic and Custom examples itself. */
export const DEMO_SET: DemoSet = 'foundry'

export type TvSlide = { src: string; alt: string }
export type TvDemo = { src: string | null; poster: string; caption: string }

/** Hero in the TV bezel: the January 3 "meet the system" episode, re-rendered with the new Neuro. */
export const TV_HERO: TvSlide = {
  src: '/tv/hero-neuro.webp',
  alt: 'NeuroChiro TV episode: meet the system that runs you, hosted by Neuro, the apricot brain in a teal cap and NeuroChiro hoodie',
}

/** Dr. Burd's name and logo on the Custom examples. Turn off before merge until he OKs public use. */
export const SHOW_BURD_BRANDING = false

export const BASIC_SLIDES: TvSlide[] = [
  { src: '/tv/basic/welcome.webp', alt: 'Basic loop still: a generic welcome for Sample Family Chiropractic with a practice QR code' },
  { src: '/tv/basic/episode.webp', alt: 'Basic loop still: the daily NeuroChiro episode, Meet your nervous system, hosted by Neuro' },
  { src: '/tv/basic/stretch.webp', alt: 'Basic loop still: stretch of the day, a gentle neck stretch, with Neuro and a QR code' },
  { src: '/tv/basic/quiz.webp', alt: 'Basic loop still: a quick quiz, how many nerve cells are in your brain' },
  { src: '/tv/basic/principle.webp', alt: 'Basic loop still: principle 27, the GPS is not broken, explained in an everyday picture' },
]

export const BASIC_DEMO: TvDemo = {
  src: '/tv/demo/basic-preview.mp4',
  poster: '/tv/demo/basic-preview.webp',
  caption: 'A short look at a Basic loop: a generic office welcome, the daily episode with Neuro, a stretch, a quiz, and a principle in everyday pictures.',
}

export const CUSTOM_SLIDES_BRANDED: TvSlide[] = [
  { src: '/tv/custom/burd/welcome.webp', alt: 'Custom loop still: welcome to The Foundry, with the office logo and a profile QR code' },
  { src: '/tv/custom/burd/follow.webp', alt: 'Custom loop still: follow The Foundry on Instagram and Facebook with a QR code for each' },
  { src: '/tv/custom/burd/review.webp', alt: 'Custom loop still: a Google review QR code for The Foundry, with three simple steps' },
  { src: '/tv/custom/burd/hours.webp', alt: 'Custom loop still: The Foundry office hours, Nashville address and a booking QR code' },
]

export const CUSTOM_SLIDES_PLAIN: TvSlide[] = [
  { src: '/tv/foundry/principle-gps.webp', alt: 'Principle 27 still: the GPS is not broken, a closed road explains the nervous system' },
  { src: '/tv/foundry/principle-straw.webp', alt: 'Principle 29 still: a pinch in the straw, a squeezed path for nerve messages' },
  { src: '/tv/foundry/principle-autopilot.webp', alt: 'Principle still: the body on autopilot, everyday pictures of the 33 principles' },
  { src: '/tv/foundry/principles-intro.webp', alt: 'The 33 principles intro still: explained in everyday pictures' },
]

export const CUSTOM_SLIDES: TvSlide[] = SHOW_BURD_BRANDING ? CUSTOM_SLIDES_BRANDED : CUSTOM_SLIDES_PLAIN

export const CUSTOM_DEMO: TvDemo = SHOW_BURD_BRANDING
  ? {
      src: '/tv/demo/foundry-preview.mp4',
      poster: '/tv/demo/foundry-preview.jpg',
      caption: 'A short look at a Custom loop for The Foundry: a branded welcome with the office QR, social and review codes, and hours and booking.',
    }
  : {
      src: null,
      poster: '/tv/foundry/principles-intro.webp',
      caption: 'A Custom loop adds your logo, socials, reviews, hours and booking. This preview is unbranded until the sample office approves public use.',
    }

export const CUSTOM_EXAMPLE_COPY = SHOW_BURD_BRANDING
  ? 'A Custom loop for The Foundry (Dr. Andrew Burd, Nashville), with the office logo, hours, reviews and booking. This is what a custom office loop looks like.'
  : 'A Custom loop adds your logo, socials, reviews, hours and booking. This preview shows unbranded frames until the sample office approves public use.'

/** @deprecated The page now uses BASIC_DEMO and CUSTOM_DEMO. Kept so older tests and a one-line swap still compile. */
export const TV_DEMO: TvDemo = BASIC_DEMO

export const JANUARY_SLIDES: TvSlide[] = [
  { src: '/tv/jan/heavy.webp', alt: 'Episode still: January can feel heavy, with a checklist of winter stressors' },
  { src: '/tv/jan/nervous-system.webp', alt: 'Episode still: meet the system that runs you, your brain sends a message and your spinal cord carries it' },
  { src: '/tv/jan/adjustment.webp', alt: 'Episode still: what an adjustment actually is, find, adjust and re-check' },
  { src: '/tv/jan/quiz.webp', alt: 'Episode still: a quick quiz, how many nerve cells are in your brain' },
  { src: '/tv/jan/myth.webp', alt: 'Episode still: myth or fact, your nervous system runs your heartbeat without you thinking about it' },
  { src: '/tv/jan/breathe.webp', alt: 'Episode still: breathe in for 4, out for 6, a breathing exercise patients can try in their chair' },
]
