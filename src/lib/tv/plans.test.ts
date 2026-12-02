import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkoutLineItems, clampScreens, priceEnvName, TV_PRICE_KEYS, tvPriceId, tvQuote, tvStatusFromStripe } from './plans.ts'

test('member branded monthly, one TV: $49/mo plus a $99 box', () => {
  const q = tvQuote({ tier: 'branded', billing: 'monthly', audience: 'member', screens: 1 })
  assert.equal(q.recurringDollars, 49)
  assert.equal(q.oneTimeDollars, 99)
  assert.equal(q.dueTodayDollars, 148)
})

test('member branded annual: $490/yr and the box is free', () => {
  const q = tvQuote({ tier: 'branded', billing: 'annual', audience: 'member', screens: 1 })
  assert.equal(q.recurringDollars, 490)
  assert.equal(q.oneTimeDollars, 0)
  assert.equal(q.lines.some((l) => l.key === 'hardware'), false)
})

test('member custom monthly adds the $149 setup and a box', () => {
  const q = tvQuote({ tier: 'custom', billing: 'monthly', audience: 'member', screens: 1 })
  assert.equal(q.recurringDollars, 99)
  assert.equal(q.oneTimeDollars, 149 + 99)
})

test('non-member prices: $99 branded, $199 custom, $199 setup', () => {
  assert.equal(tvQuote({ tier: 'branded', billing: 'monthly', audience: 'nonmember', screens: 1 }).recurringDollars, 99)
  assert.equal(tvQuote({ tier: 'branded', billing: 'annual', audience: 'nonmember', screens: 1 }).recurringDollars, 990)
  const custom = tvQuote({ tier: 'custom', billing: 'annual', audience: 'nonmember', screens: 1 })
  assert.equal(custom.recurringDollars, 1990)
  assert.equal(custom.oneTimeDollars, 199)
})

test('extra screens are $19/mo or $190/yr each, and each monthly TV gets a box', () => {
  const monthly = tvQuote({ tier: 'branded', billing: 'monthly', audience: 'member', screens: 3 })
  assert.equal(monthly.recurringDollars, 49 + 2 * 19)
  assert.equal(monthly.oneTimeDollars, 3 * 99)
  const annual = tvQuote({ tier: 'branded', billing: 'annual', audience: 'member', screens: 3 })
  assert.equal(annual.recurringDollars, 490 + 2 * 190)
})

test('screen count is clamped to 1..10', () => {
  assert.equal(clampScreens(0), 1)
  assert.equal(clampScreens('abc'), 1)
  assert.equal(clampScreens(99), 10)
  assert.equal(clampScreens(2.7), 2)
})

test('every quote line maps to a live price id, env can override', () => {
  for (const key of TV_PRICE_KEYS) assert.match(tvPriceId(key, {}), /^price_/)
  const env = { [priceEnvName('hardware')]: 'price_test123' }
  assert.equal(tvPriceId('hardware', env), 'price_test123')
  const q = tvQuote({ tier: 'custom', billing: 'monthly', audience: 'nonmember', screens: 2 })
  const items = checkoutLineItems(q, env)
  assert.equal(items.length, 4)
  assert.deepEqual(items.find((i) => i.price === 'price_test123'), { price: 'price_test123', quantity: 2 })
})

test('stripe status mapping', () => {
  assert.equal(tvStatusFromStripe('active'), 'active')
  assert.equal(tvStatusFromStripe('past_due'), 'past_due')
  assert.equal(tvStatusFromStripe('canceled'), 'canceled')
  assert.equal(tvStatusFromStripe(undefined), 'pending')
})
