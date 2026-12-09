import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clampScreens, knownLineItems, priceEnvName, TV_LOOKUP_KEYS, TV_PRICE_KEYS, tvPriceId, tvQuote, tvStatusFromStripe, ANNUAL_BILLING_OPEN } from './plans.ts'

const cases = [
  // tier, audience, founding, monthly, one-time
  ['branded', 'member', true, 29, 99],
  ['custom', 'member', true, 99, 249],
  ['branded', 'member', false, 39, 99],
  ['custom', 'member', false, 129, 249],
  ['branded', 'nonmember', false, 69, 199],
  ['custom', 'nonmember', false, 199, 399],
] as const

test('every tier, audience and founding state matches the Dec 8 pricing card', () => {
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
  assert.equal(q.recurringDollars, 69)
})

test('there is no hardware fee and no trial: the first invoice is month one plus the one-time fee', () => {
  const q = tvQuote({ tier: 'custom', audience: 'member', screens: 3, founding: true })
  assert.equal(q.lines.some((l) => /hardware|box/i.test(l.key + l.label)), false)
  // $99 + 2 extra TVs at $19, plus the $249 build fee once per office
  assert.equal(q.recurringDollars, 99 + 38)
  assert.equal(q.oneTimeDollars, 249)
  assert.equal(q.lines.find((l) => l.key === 'extra_monthly')?.quantity, 2)
})

test('labels say Basic, never Branded', () => {
  const q = tvQuote({ tier: 'branded', audience: 'member', screens: 1, founding: true })
  assert.ok(q.lines[0].label.includes('Basic'))
  assert.ok(!q.lines.some((l) => /branded/i.test(l.label)))
})

test('annual billing is 10 months for the price of 12, and setup fees stay the same', () => {
  assert.equal(ANNUAL_BILLING_OPEN, true)
  const cases = [
    ['branded', 'member', true, 290, 99],
    ['custom', 'member', true, 990, 249],
    ['branded', 'member', false, 390, 99],
    ['custom', 'member', false, 1290, 249],
    ['branded', 'nonmember', false, 690, 199],
    ['custom', 'nonmember', false, 1990, 399],
  ] as const
  for (const [tier, audience, founding, annual, oneTime] of cases) {
    const q = tvQuote({ tier, audience, screens: 1, founding, billing: 'annual' })
    assert.equal(q.billing, 'annual')
    assert.equal(q.recurringDollars, annual, `${tier} ${audience} founding=${founding} annual`)
    assert.equal(q.oneTimeDollars, oneTime)
    assert.equal(q.dueTodayDollars, annual + oneTime)
    assert.ok(q.lines[0].key.endsWith('_annual'))
  }
  const extras = tvQuote({ tier: 'custom', audience: 'member', screens: 3, founding: true, billing: 'annual' })
  assert.equal(extras.recurringDollars, 990 + 380)
  assert.equal(extras.lines.find((l) => l.key === 'extra_annual')?.unitDollars, 190)
  assert.equal(extras.oneTimeDollars, 249)
})

test('the new Dec 8 prices are recorded, and the old $490 and $990 member prices are not used', () => {
  assert.equal(tvPriceId('plan_branded_member_annual', {}), 'price_1UkZDXQ4WJOENoxrcbvnpS8M')
  assert.equal(tvPriceId('plan_custom_member_annual', {}), 'price_1UkZDYQ4WJOENoxrEdIQeR7o')
  assert.notEqual(tvPriceId('plan_branded_member_annual', {}), 'price_1UiGa0Q4WJOENoxrkje7z6aY')
  assert.equal(tvPriceId('extra_annual', {}), 'price_1UiGaJQ4WJOENoxrBfFWni0F')
  assert.equal(TV_LOOKUP_KEYS.plan_branded_nonmember_annual, 'nctv_basic_nonmember_annual_v2')
  assert.equal(TV_LOOKUP_KEYS.plan_custom_nonmember_annual, 'nctv_custom_nonmember_annual_v2')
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

test('env override wins, recorded ids are used', () => {
  const env = { [priceEnvName('setup_custom_member')]: 'price_test123' }
  assert.equal(tvPriceId('setup_custom_member', env), 'price_test123')
  assert.equal(tvPriceId('extra_monthly', {}), 'price_1UiGaGQ4WJOENoxrlvAUbzgo')
  assert.equal(tvPriceId('plan_branded_founding_monthly', {}), 'price_1UkZDJQ4WJOENoxrgeqlIsQG')
  const items = knownLineItems(tvQuote({ tier: 'branded', audience: 'member', screens: 1, founding: false }), {})
  assert.equal(items[0].price, 'price_1UkZDVQ4WJOENoxrjASPEY6O')
})

test('Stripe subscription status maps onto the TV status', () => {
  assert.equal(tvStatusFromStripe('active'), 'active')
  assert.equal(tvStatusFromStripe('trialing'), 'active')
  assert.equal(tvStatusFromStripe('past_due'), 'past_due')
  assert.equal(tvStatusFromStripe('canceled'), 'canceled')
  assert.equal(tvStatusFromStripe('incomplete'), 'incomplete')
  assert.equal(tvStatusFromStripe(undefined), 'pending')
})
