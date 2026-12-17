import test from 'node:test'
import assert from 'node:assert/strict'
import { amountForCurrency, localTierLabel, priceSupportsCurrency } from './prices.ts'
import { applicationChargePriceId, applicationPriceLabel } from './tier-choice.ts'

const ENV = {
  NODE_ENV: 'test',
  STRIPE_DOCTOR_MEMBER_MONTHLY_PRICE_ID: 'price_member_month',
  STRIPE_DOCTOR_MEMBER_ANNUAL_PRICE_ID: 'price_member_year',
  STRIPE_DOCTOR_GROWTH_MONTHLY_PRICE_ID: 'price_growth_month',
  STRIPE_DOCTOR_GROWTH_ANNUAL_PRICE_ID: 'price_growth_year',
  STRIPE_DOCTOR_DONE_FOR_YOU_MONTHLY_PRICE_ID: 'price_dfy_month',
  STRIPE_DOCTOR_DONE_FOR_YOU_ANNUAL_PRICE_ID: 'price_dfy_year',
} as NodeJS.ProcessEnv

test('each level and interval charges its own Stripe price', () => {
  const expected: Array<['member' | 'growth' | 'done_for_you', 'monthly' | 'annual', string]> = [
    ['member', 'monthly', 'price_member_month'],
    ['member', 'annual', 'price_member_year'],
    ['growth', 'monthly', 'price_growth_month'],
    ['growth', 'annual', 'price_growth_year'],
    ['done_for_you', 'monthly', 'price_dfy_month'],
    ['done_for_you', 'annual', 'price_dfy_year'],
  ]
  for (const [tier, cycle, priceId] of expected) {
    assert.equal(applicationChargePriceId({ tier, cycle, currency: 'USD', env: ENV }), priceId)
    assert.equal(applicationChargePriceId({ tier, cycle, currency: 'CAD', env: ENV }), priceId)
  }
})

test('member falls back to the country price only when the member price id is unset', () => {
  const env = { NODE_ENV: 'test', STRIPE_DOCTOR_PRICE_CAD_MONTHLY: 'price_cad_month' } as NodeJS.ProcessEnv
  assert.equal(applicationChargePriceId({ tier: 'member', cycle: 'monthly', currency: 'CAD', env }), 'price_cad_month')
  assert.equal(applicationChargePriceId({ tier: 'growth', cycle: 'monthly', currency: 'USD', env }), '')
  assert.equal(applicationChargePriceId({ tier: 'done_for_you', cycle: 'annual', currency: 'USD', env }), '')
})

test('local currency options win over the USD price default', () => {
  const price = {
    currency: 'usd',
    unit_amount: 9900,
    currency_options: {
      cad: { unit_amount: 13900 },
      gbp: { unit_amount: 7900 },
      aud: { unit_amount: 15900 },
    },
  }
  assert.deepEqual(amountForCurrency(price, 'cad'), { currency: 'cad', unitAmount: 13900, matched: true })
  assert.deepEqual(amountForCurrency(price, 'gbp'), { currency: 'gbp', unitAmount: 7900, matched: true })
  assert.deepEqual(amountForCurrency(price, 'usd'), { currency: 'usd', unitAmount: 9900, matched: true })
  assert.equal(amountForCurrency(price, 'nzd').matched, false)
  assert.equal(priceSupportsCurrency(price, 'aud'), true)
  assert.equal(priceSupportsCurrency(price, 'eur'), false)
  assert.equal(localTierLabel('CAD', 'growth', 'monthly'), 'CA$359 per month')
  assert.equal(localTierLabel('CAD', 'done_for_you', 'annual'), 'CA$7,190 per year')
  assert.equal(localTierLabel('GBP', 'done_for_you', 'monthly'), '£389 per month')
  assert.equal(localTierLabel('GBP', 'growth', 'annual'), '£1,990 per year')
  assert.equal(localTierLabel('EUR', 'member', 'monthly'), '€89 per month')
  assert.equal(localTierLabel('AED', 'member', 'annual'), 'AED 3,640 per year')
  assert.equal(applicationPriceLabel('growth', 'monthly', null, 'cad'), 'CA$359 per month')
  assert.equal(applicationPriceLabel('member', 'annual', 79000, 'gbp'), '£790.00 per year')
})

test('the saved price label comes from Stripe, then the level config', () => {
  assert.equal(applicationPriceLabel('growth', 'monthly', 24900, 'usd'), '$249.00 per month')
  assert.equal(applicationPriceLabel('done_for_you', 'annual', 499000, 'usd'), '$4,990.00 per year')
  assert.equal(applicationPriceLabel('member', 'monthly'), '$99 per month')
  assert.equal(applicationPriceLabel('member', 'annual'), '$990 per year')
  assert.equal(applicationPriceLabel('growth', 'annual').includes('$199'), false)
  assert.equal(applicationPriceLabel('done_for_you', 'monthly').includes('$99'), false)
})
