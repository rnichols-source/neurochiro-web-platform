import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as config from './page-config.ts'
import { visibleTestimonials, TV_TESTIMONIALS, TV_DEMO, DEMO_SET, SHOW_BURD_BRANDING, BASIC_SLIDES, CUSTOM_SLIDES, CUSTOM_SLIDES_BRANDED, CUSTOM_SLIDES_PLAIN, TV_HERO } from './page-config.ts'

test('there is no trial or guarantee path left in the page config', () => {
  for (const name of ['guaranteeMode', 'guaranteeCopy', 'trialDays', 'TV_TRIAL_DAYS', 'TV_MONEY_BACK_DAYS']) assert.equal(name in config, false, name)
})

test('testimonials stay hidden until real approved quotes exist', () => {
  assert.equal(TV_TESTIMONIALS.length, 0)
  assert.deepEqual(visibleTestimonials(), [])
  const good = { quote: 'The patients ask about the screen every week.', name: 'Dr. A', practice: 'A Chiropractic', approvedOn: '2027-01-15' }
  assert.equal(visibleTestimonials([good]).length, 1)
  assert.equal(visibleTestimonials([{ ...good, approvedOn: '' }]).length, 0)
  assert.equal(visibleTestimonials([{ ...good, quote: 'It cured my patients.' }]).length, 0)
  assert.equal(visibleTestimonials([{ ...good, quote: 'Great \u2014 really great for the office.' }]).length, 0)
  assert.equal(visibleTestimonials([{ ...good, quote: 'short' }]).length, 0)
})

test('demo video slot points at a file on this site, and the January demo stays available', () => {
  assert.ok(TV_DEMO.src === null || TV_DEMO.src.startsWith('/tv/demo/'))
  assert.ok(['foundry', 'january'].includes(DEMO_SET))
  assert.ok(!/[\u2013\u2014]/.test(TV_DEMO.caption))
})

test('the hero uses the new Neuro episode still, not the old January mascot frame', () => {
  assert.equal(TV_HERO.src, '/tv/hero-neuro.webp')
  assert.ok(/Neuro/.test(TV_HERO.alt))
  assert.ok(!TV_HERO.src.includes('/tv/jan/nervous-system'))
})

test('examples are split into Basic and Custom, and Burd branding is a single flag', () => {
  assert.equal(typeof SHOW_BURD_BRANDING, 'boolean')
  assert.ok(BASIC_SLIDES.length >= 5)
  assert.ok(BASIC_SLIDES.every((s) => s.src.startsWith('/tv/basic/')))
  assert.ok(CUSTOM_SLIDES_BRANDED.every((s) => s.src.startsWith('/tv/custom/burd/')))
  assert.ok(CUSTOM_SLIDES_PLAIN.every((s) => s.src.startsWith('/tv/foundry/principle') || s.src.includes('principles-intro')))
  assert.deepEqual(CUSTOM_SLIDES, SHOW_BURD_BRANDING ? CUSTOM_SLIDES_BRANDED : CUSTOM_SLIDES_PLAIN)
  for (const slide of [...BASIC_SLIDES, ...CUSTOM_SLIDES, TV_HERO]) assert.ok(!/[\u2013\u2014]/.test(slide.alt + (TV_DEMO.caption)))
})
