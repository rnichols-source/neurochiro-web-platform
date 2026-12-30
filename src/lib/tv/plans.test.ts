import { test } from 'node:test'
import assert from 'node:assert/strict'
import { annualPayLine, clampScreens, knownLineItems, priceEnvName, TV_LOOKUP_KEYS, TV_PRICE_KEYS, tvPriceId, tvQuote, tvStatusFromStripe, ANNUAL_BILLING_OPEN, DEFAULT_TV_BILLING, tvCardPriceLine } from './plans.ts'

const cases = [
  // tier, audience, founding, monthly, one-time
  ['branded', 'member', true, 29, 249],
  ['custom', 'member', true, 99, 349],
  ['branded', 'member', false, 39, 249],
  ['custom', 'member', false, 129, 349],
  ['branded', 'nonmember', false, 69, 299],
  ['custom', 'nonmember', false, 199, 499],
  ['branded', 'nonmember', true, 49, 299],
  ['custom', 'nonmember', true, 149, 499],
] as const

test('every tier, audience and founding state matches the Dec 8 recurring prices and Dec 30 setup fees', () => {
  for (const [tier, audience, founding, monthly, oneTime] of cases) {
    const q = tvQuote({ tier, audience, screens: 1, founding })
    assert.equal(q.recurringDollars, monthly, `${tier} ${audience} founding=${founding} monthly`)
    assert.equal(q.oneTimeDollars, oneTime, `${tier} ${audience} one time`)
    assert.equal(q.dueTodayDollars, monthly + oneTime)
    assert.equal(q.lines.length, 2)
  }
})

test('founding applies to a non-member too, at the non-member founding price, with its own price keys', () => {
  const q = tvQuote({ tier: 'branded', audience: 'nonmember', screens: 1, founding: true })
  assert.equal(q.founding, true)
  assert.equal(q.recurringDollars, 49)
  assert.equal(q.lines[0].key, 'plan_branded_nonmember_founding_monthly')
  assert.equal(q.lines[1].key, 'setup_branded_nonmember')
  assert.ok(q.lines[0].label.includes('founding price'))
  assert.ok(!q.lines[0].label.includes('founding member'))
  const m = tvQuote({ tier: 'custom', audience: 'member', screens: 1, founding: true })
  assert.equal(m.lines[0].key, 'plan_custom_founding_monthly')
})

test('annual checkout carries the setup or build fee as a one-time line in the same session', () => {
  for (const audience of ['member', 'nonmember'] as const) {
    for (const founding of [true, false]) {
      for (const tier of ['branded', 'custom'] as const) {
        const q = tvQuote({ tier, audience, screens: 2, founding, billing: 'annual' })
        const setup = q.lines.filter((l) => !l.recurring)
        assert.equal(setup.length, 2)
        assert.equal(setup[0].key, `setup_${tier}_${audience}`)
        assert.equal(setup[1].key, 'setup_extra_screen')
        assert.equal(setup[1].quantity, 1)
        assert.equal(setup[1].unitDollars, 199)
        const items = knownLineItems(q, {})
        assert.equal(items.length, q.lines.length)
        assert.ok(items.every((i) => i.price && i.price.startsWith('price_')), 'every line has a recorded price id')
        assert.equal(q.dueTodayDollars, q.recurringDollars + q.oneTimeDollars)
      }
    }
  }
})

test('the pay-annually line adds the fee in, for members and non-members', () => {
  assert.equal(annualPayLine({ tier: 'branded', audience: 'member', founding: true }), 'Pay annually: $290/yr + $249 setup = $539 today')
  assert.equal(annualPayLine({ tier: 'custom', audience: 'member', founding: true }), 'Pay annually: $990/yr + $349 build = $1,339 today')
  assert.equal(annualPayLine({ tier: 'branded', audience: 'nonmember', founding: true }), 'Pay annually: $490/yr + $299 setup = $789 today')
  assert.equal(annualPayLine({ tier: 'custom', audience: 'nonmember', founding: true }), 'Pay annually: $1,490/yr + $499 build = $1,989 today')
  assert.equal(annualPayLine({ tier: 'branded', audience: 'nonmember' }), 'Pay annually: $690/yr + $299 setup = $989 today')
  assert.equal(annualPayLine({ tier: 'custom', audience: 'member' }), 'Pay annually: $1,290/yr + $349 build = $1,639 today')
})

test('there is no hardware fee and no trial: the first invoice is month one plus the one-time fees', () => {
  const q = tvQuote({ tier: 'custom', audience: 'member', screens: 3, founding: true })
  assert.equal(q.lines.some((l) => /hardware|box/i.test(l.key + l.label)), false)
  // $99 + 2 extra TVs at $19, plus the $349 build fee and $199 for each extra TV
  assert.equal(q.recurringDollars, 99 + 38)
  assert.equal(q.oneTimeDollars, 349 + 199 * 2)
  assert.equal(q.lines.find((l) => l.key === 'extra_monthly')?.quantity, 2)
  assert.equal(q.lines.find((l) => l.key === 'setup_extra_screen')?.quantity, 2)
})

test('a one-screen order has no extra TV setup fee, and extra TVs add $199 each on monthly and annual', () => {
  const one = tvQuote({ tier: 'branded', audience: 'member', screens: 1, founding: true, billing: 'monthly' })
  assert.equal(one.lines.some((l) => l.key === 'setup_extra_screen'), false)
  assert.equal(one.oneTimeDollars, 249)
  for (const billing of ['monthly', 'annual'] as const) {
    const extras = tvQuote({ tier: 'branded', audience: 'nonmember', screens: 3, founding: false, billing })
    const extraSetup = extras.lines.find((l) => l.key === 'setup_extra_screen')
    assert.equal(extraSetup?.quantity, 2)
    assert.equal(extraSetup?.unitDollars, 199)
    assert.equal(extraSetup?.recurring, false)
    assert.equal(extras.oneTimeDollars, 299 + 199 * 2)
    assert.equal(extras.dueTodayDollars, extras.recurringDollars + extras.oneTimeDollars)
  }
})

test('labels say Basic, never Branded', () => {
  const q = tvQuote({ tier: 'branded', audience: 'member', screens: 1, founding: true })
  assert.ok(q.lines[0].label.includes('Basic'))
  assert.ok(!q.lines.some((l) => /branded/i.test(l.label)))
})

test('annual billing is 10 months for the price of 12, and setup fees stay the same', () => {
  assert.equal(ANNUAL_BILLING_OPEN, true)
  const cases = [
    ['branded', 'member', true, 290, 249],
    ['custom', 'member', true, 990, 349],
    ['branded', 'member', false, 390, 249],
    ['custom', 'member', false, 1290, 349],
    ['branded', 'nonmember', false, 690, 299],
    ['custom', 'nonmember', false, 1990, 499],
    ['branded', 'nonmember', true, 490, 299],
    ['custom', 'nonmember', true, 1490, 499],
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
  assert.equal(extras.oneTimeDollars, 349 + 199 * 2)
  assert.equal(extras.lines.find((l) => l.key === 'setup_extra_screen')?.quantity, 2)
})

test('the new Dec 8 prices are recorded, and the old $490 and $990 member prices are not used', () => {
  assert.equal(tvPriceId('plan_branded_member_annual', {}), 'price_1UkZDXQ4WJOENoxrcbvnpS8M')
  assert.equal(tvPriceId('plan_custom_member_annual', {}), 'price_1UkZDYQ4WJOENoxrEdIQeR7o')
  assert.notEqual(tvPriceId('plan_branded_member_annual', {}), 'price_1UiGa0Q4WJOENoxrkje7z6aY')
  assert.equal(tvPriceId('extra_annual', {}), 'price_1UiGaJQ4WJOENoxrBfFWni0F')
  assert.equal(TV_LOOKUP_KEYS.plan_branded_nonmember_annual, 'nctv_basic_nonmember_annual_v2')
  assert.equal(TV_LOOKUP_KEYS.plan_custom_nonmember_annual, 'nctv_custom_nonmember_annual_v2')
  assert.equal(tvPriceId('setup_branded_member', {}), 'price_1UsN1AQ4WJOENoxrvBbODwic')
  assert.equal(tvPriceId('setup_branded_nonmember', {}), 'price_1UsN1CQ4WJOENoxrj3TTjJDM')
  assert.equal(tvPriceId('setup_custom_member', {}), 'price_1UsN1EQ4WJOENoxrp0bIBN4m')
  assert.equal(tvPriceId('setup_custom_nonmember', {}), 'price_1UsN1FQ4WJOENoxrDe6H124t')
  assert.equal(tvPriceId('setup_extra_screen', {}), 'price_1UsN1HQ4WJOENoxrjW43Kpab')
  assert.equal(TV_LOOKUP_KEYS.setup_branded_member, 'nctv_basic_setup_member_v2')
  assert.equal(TV_LOOKUP_KEYS.setup_extra_screen, 'nctv_extra_screen_setup')
  assert.notEqual(tvPriceId('setup_branded_member', {}), 'price_1UkZDkQ4WJOENoxrXTyMBHaV')
})

test('the four non-member founding prices are recorded with their lookup keys', () => {
  assert.equal(tvPriceId('plan_branded_nonmember_founding_monthly', {}), 'price_1UkZkBQ4WJOENoxrEUbUwJC2')
  assert.equal(tvPriceId('plan_custom_nonmember_founding_monthly', {}), 'price_1UkZkGQ4WJOENoxrNaByJn2U')
  assert.equal(tvPriceId('plan_branded_nonmember_founding_annual', {}), 'price_1UkZkHQ4WJOENoxrkHMLx9ni')
  assert.equal(tvPriceId('plan_custom_nonmember_founding_annual', {}), 'price_1UkZkJQ4WJOENoxrZliYTjNZ')
  assert.equal(TV_LOOKUP_KEYS.plan_branded_nonmember_founding_monthly, 'nctv_basic_nonmember_founding_monthly')
  assert.equal(TV_LOOKUP_KEYS.plan_custom_nonmember_founding_annual, 'nctv_custom_nonmember_founding_annual')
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

test('annual is the default billing selection', () => {
  assert.equal(DEFAULT_TV_BILLING, 'annual')
})

test('the plan card price line is clear in annual and monthly views and compares with the same audience', () => {
  const line = (tier: 'branded' | 'custom', audience: 'member' | 'nonmember', founding: boolean, billing: 'monthly' | 'annual') => tvCardPriceLine({ tier, audience, founding, billing })
  assert.equal(line('branded', 'nonmember', true, 'annual'), 'Founding price, locked in while your plan stays active. Or $49/mo billed monthly. After the first 50 offices: $690/yr.')
  assert.equal(line('branded', 'nonmember', true, 'monthly'), 'Founding price, locked in while your plan stays active. Or $490/yr billed annually. After the first 50 offices: $69/mo.')
  assert.equal(line('custom', 'nonmember', true, 'annual'), 'Founding price, locked in while your plan stays active. Or $149/mo billed monthly. After the first 50 offices: $1,990/yr.')
  assert.equal(line('branded', 'member', true, 'annual'), 'Founding price, locked in while your plan stays active. Or $29/mo billed monthly. After the first 50 offices: $390/yr.')
  assert.equal(line('branded', 'member', true, 'monthly'), 'Founding price, locked in while your plan stays active. Or $290/yr billed annually. After the first 50 offices: $39/mo.')
  assert.equal(line('custom', 'member', true, 'annual'), 'Founding price, locked in while your plan stays active. Or $99/mo billed monthly. After the first 50 offices: $1,290/yr.')
  assert.equal(line('branded', 'member', false, 'annual'), 'Member price. Or $39/mo billed monthly.')
  assert.equal(line('branded', 'nonmember', false, 'monthly'), 'Non-member price. Or $690/yr billed annually.')
  for (const tier of ['branded', 'custom'] as const) for (const audience of ['member', 'nonmember'] as const) for (const founding of [true, false]) for (const billing of ['monthly', 'annual'] as const) {
    const t = line(tier, audience, founding, billing)
    assert.ok(!/[\u2013\u2014]/.test(t))
    assert.ok(/\/(mo|yr)\b/.test(t), t)
    assert.ok(!/founding member/i.test(t))
  }
})
