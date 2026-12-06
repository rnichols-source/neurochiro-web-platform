import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clampScreens, knownLineItems, priceEnvName, TV_LOOKUP_KEYS, TV_PRICE_KEYS, tvPriceId, tvQuote, tvStatusFromStripe, ANNUAL_BILLING_OPEN } from './plans.ts'

const cases = [
  // tier, audience, founding, monthly, one-time
  ['branded', 'member', true, 33, 99],
  ['custom', 'member', true, 79, 249],
  ['branded', 'member', false, 49, 99],
  ['custom', 'member', false, 99, 249],
  ['branded', 'nonmember', false, 79, 199],
  ['custom', 'nonmember', false, 149, 399],
] as const

test('every tier, audience and founding state matches the Dec 5 pricing card', () => {
  for (const [tier, audience, founding, monthly, oneTime] of cases) {
    const q = tvQuote({ tier, audience, screens: 1, founding })
    assert.equal(q.recurringDollars, monthly, `${tier} ${audience} founding=${founding} monthly`)
    assert.equal(q.oneTimeDollars, oneTime, `${tier} ${audience} one time`)
    assert.equal(q.dueTodayDollars, monthly + oneTime)
    assert.equal(q.lines.length, 2)
  }
})

test('founding never applies to a non-member', () => {
  const q = tvQuote({ tier: 'branded', audience: 'nonmember', screens: 1, founding: true })
  assert.equal(q.founding, false)
  assert.equal(q.recurringDollars, 79)
})

test('there is no hardware fee and no trial: the first invoice is month one plus the one-time fee', () => {
  const q = tvQuote({ tier: 'custom', audience: 'member', screens: 3, founding: true })
  assert.equal(q.lines.some((l) => /hardware|box/i.test(l.key + l.label)), false)
  // $79 + 2 extra TVs at $19, plus the $249 build fee once per office
  assert.equal(q.recurringDollars, 79 + 38)
  assert.equal(q.oneTimeDollars, 249)
  assert.equal(q.lines.find((l) => l.key === 'extra_monthly')?.quantity, 2)
})

test('labels say Basic, never Branded', () => {
  const q = tvQuote({ tier: 'branded', audience: 'member', screens: 1, founding: true })
  assert.ok(q.lines[0].label.includes('Basic'))
  assert.ok(!q.lines.some((l) => /branded/i.test(l.label)))
})

test('annual billing is closed at launch', () => {
  assert.equal(ANNUAL_BILLING_OPEN, false)
})

test('clampScreens keeps 1 to 10', () => {
  assert.equal(clampScreens(0), 1)
  assert.equal(clampScreens('3'), 3)
  assert.equal(clampScreens(99), 10)
  assert.equal(clampScreens('abc'), 1)
})

test('every price key has a lookup key and a stable env override name', () => {
  for (const key of TV_PRICE_KEYS) assert.ok(TV_LOOKUP_KEYS[key].startsWith('nctv_'))
  assert.equal(new Set(Object.values(TV_LOOKUP_KEYS)).size, TV_PRICE_KEYS.length)
  assert.equal(priceEnvName('plan_branded_founding_monthly'), 'STRIPE_TV_PLAN_BRANDED_FOUNDING_MONTHLY_PRICE_ID')
})

test('env override wins, recorded ids are used, unrecorded keys come back null for lookup', () => {
  const env = { [priceEnvName('setup_custom_member')]: 'price_test123' }
  assert.equal(tvPriceId('setup_custom_member', env), 'price_test123')
  assert.equal(tvPriceId('plan_branded_member_monthly', {}), 'price_1UiGZxQ4WJOENoxrm0TM1ghX')
  assert.equal(tvPriceId('plan_branded_founding_monthly', {}) === null || tvPriceId('plan_branded_founding_monthly', {})?.startsWith('price_'), true)
  const items = knownLineItems(tvQuote({ tier: 'branded', audience: 'member', screens: 1, founding: false }), {})
  assert.equal(items[0].price, 'price_1UiGZxQ4WJOENoxrm0TM1ghX')
})

test('Stripe subscription status maps onto the TV status', () => {
  assert.equal(tvStatusFromStripe('active'), 'active')
  assert.equal(tvStatusFromStripe('trialing'), 'active')
  assert.equal(tvStatusFromStripe('past_due'), 'past_due')
  assert.equal(tvStatusFromStripe('canceled'), 'canceled')
  assert.equal(tvStatusFromStripe('incomplete'), 'incomplete')
  assert.equal(tvStatusFromStripe(undefined), 'pending')
})
