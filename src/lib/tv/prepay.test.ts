import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isPrepayPeriod, nextChargeLine, prepaidLineName, prepaidTrialEnd, prepayCheckoutMessage, TV_PLAN_STARTS_AT, TV_PREPAID_ENDS_AT, TV_REFUND_COPY, TV_RESERVE_HEADLINE, TV_SHIPS_COPY } from './prepay.ts'
import { tvQuote } from './plans.ts'

test('the plan starts at midnight Eastern on January 1, 2027, and prepay runs until then', () => {
  assert.equal(TV_PLAN_STARTS_AT, '2027-01-01T05:00:00.000Z')
  assert.equal(isPrepayPeriod(new Date('2026-12-08T21:00:00-05:00')), true)
  assert.equal(isPrepayPeriod(new Date('2026-12-31T23:59:59-05:00')), true)
  assert.equal(isPrepayPeriod(new Date('2027-01-01T00:00:00-05:00')), false)
})

test('the subscription first bills when the prepaid period ends: Jan 1, 2028 annual, Feb 1, 2027 monthly', () => {
  assert.equal(TV_PREPAID_ENDS_AT.annual, '2028-01-01T05:00:00.000Z')
  assert.equal(TV_PREPAID_ENDS_AT.monthly, '2027-02-01T05:00:00.000Z')
  assert.equal(prepaidTrialEnd('annual'), Date.parse('2028-01-01T00:00:00-05:00') / 1000)
  assert.equal(prepaidTrialEnd('monthly'), Date.parse('2027-02-01T00:00:00-05:00') / 1000)
})

test('today = one-time fee + first period, next = one period, for each audience (founding)', () => {
  const cases = [
    ['member', 'annual', 'branded', 389, 290],
    ['member', 'monthly', 'branded', 128, 29],
    ['member', 'annual', 'custom', 1239, 990],
    ['member', 'monthly', 'custom', 348, 99],
    ['nonmember', 'annual', 'branded', 689, 490],
    ['nonmember', 'monthly', 'branded', 248, 49],
    ['nonmember', 'annual', 'custom', 1889, 1490],
    ['nonmember', 'monthly', 'custom', 548, 149],
  ] as const
  for (const [audience, billing, tier, today, next] of cases) {
    const q = tvQuote({ tier, audience, billing, screens: 1, founding: true })
    assert.equal(q.dueTodayDollars, today, `${audience} ${billing} ${tier} today`)
    assert.equal(q.recurringDollars, next, `${audience} ${billing} ${tier} next`)
  }
})

test('receipt and checkout copy name the dates, the refund and no December charge, with no dashes', () => {
  assert.equal(prepaidLineName('Basic', 'annual'), 'NeuroChiro TV Basic, first year: Jan 1, 2027 to Jan 1, 2028')
  assert.equal(prepaidLineName('Custom', 'monthly', true), 'NeuroChiro TV Custom, extra TV, first month: January 2027')
  const dec = new Date('2026-12-10T12:00:00Z')
  assert.equal(nextChargeLine(290, 'annual', dec), 'Next charge: $290 on January 1, 2028.')
  assert.equal(nextChargeLine(1490, 'annual', dec), 'Next charge: $1,490 on January 1, 2028.')
  assert.equal(nextChargeLine(49, 'monthly', dec), 'Next charge: $49 on February 1, 2027.')
  assert.equal(nextChargeLine(49, 'monthly', new Date('2027-03-01T12:00:00Z')), 'Then $49 every month.')
  const msg = prepayCheckoutMessage('annual', 290)
  assert.ok(msg.includes('January 1, 2027 to January 1, 2028'))
  assert.ok(msg.includes('$290 on January 1, 2028'))
  assert.ok(msg.includes('full refund'))
  assert.ok(msg.length <= 1200, 'Stripe custom_text limit')
  for (const t of [msg, prepayCheckoutMessage('monthly', 49), TV_RESERVE_HEADLINE, TV_SHIPS_COPY, TV_REFUND_COPY]) assert.ok(!/[\u2013\u2014]/.test(t))
})

test('the Stripe checkout text says paid today and gives the next charge date', () => {
  const a = prepayCheckoutMessage('annual', 290)
  assert.ok(a.startsWith('Paid today. Your plan starts January 1, 2027. Nothing more is charged until January 1, 2028.'))
  const m = prepayCheckoutMessage('monthly', 49)
  assert.ok(m.includes('Nothing more is charged until February 1, 2027.'))
  assert.ok(m.includes('$49 on February 1, 2027'))
})
