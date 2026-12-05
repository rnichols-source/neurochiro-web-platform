import { test } from 'node:test'
import assert from 'node:assert/strict'
import { guaranteeCopy, guaranteeMode, trialDays, visibleTestimonials, TV_TESTIMONIALS, TV_DEMO } from './page-config.ts'

test('guarantee is off unless explicitly turned on', () => {
  assert.equal(guaranteeMode({}), 'off')
  assert.equal(guaranteeMode({ NEUROCHIRO_TV_GUARANTEE: '' }), 'off')
  assert.equal(guaranteeMode({ NEUROCHIRO_TV_GUARANTEE: 'yes' }), 'off')
  assert.equal(guaranteeMode({ NEUROCHIRO_TV_GUARANTEE: 'Trial' }), 'trial')
  assert.equal(guaranteeMode({ NEUROCHIRO_TV_GUARANTEE: 'money_back' }), 'money_back')
  assert.equal(guaranteeCopy('off'), null)
  assert.equal(trialDays('off'), 0)
  assert.equal(trialDays('money_back'), 0)
  assert.equal(trialDays('trial'), 14)
})

test('guarantee copy has no dashes and names the days', () => {
  for (const mode of ['trial', 'money_back'] as const) {
    const c = guaranteeCopy(mode)!
    assert.ok(!/[\u2013\u2014]/.test(`${c.title}${c.body}${c.short}`))
  }
  assert.ok(guaranteeCopy('money_back')!.body.includes('30 days'))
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

test('demo video slot points at a file on this site', () => {
  assert.ok(TV_DEMO.src === null || TV_DEMO.src.startsWith('/tv/demo/'))
})
