import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COMPARISON_ROWS,
  DOCTOR_MEMBERSHIP_PRICES,
  UPGRADE_PRICE_ENV,
  formatPlanMoney,
  isMissingMembershipPlanColumn,
  membershipHeadline,
  planFromPriceId,
  planToRecord,
  publicMembershipCopy,
  publicTierOffers,
  upgradeCheckoutFields,
  upgradeCheckoutReady,
  upgradePriceId,
  usdMemberPriceCopy,
} from './membership-levels.ts'

test('three public prices, annual is two months free', () => {
  assert.equal(DOCTOR_MEMBERSHIP_PRICES.member.monthly, 99)
  assert.equal(DOCTOR_MEMBERSHIP_PRICES.member.annual, 990)
  assert.equal(DOCTOR_MEMBERSHIP_PRICES.growth.monthly, 249)
  assert.equal(DOCTOR_MEMBERSHIP_PRICES.growth.annual, 2490)
  assert.equal(DOCTOR_MEMBERSHIP_PRICES.done_for_you.monthly, 499)
  assert.equal(DOCTOR_MEMBERSHIP_PRICES.done_for_you.annual, 4990)
  for (const price of Object.values(DOCTOR_MEMBERSHIP_PRICES)) {
    assert.equal(price.annual, price.monthly * 10)
  }
  assert.equal(formatPlanMoney(2490), '$2,490')
})

test('upgrade checkout uses a price id and does nothing when the env var is missing or not a price', () => {
  const env = {
    NODE_ENV: 'test',
    STRIPE_DOCTOR_GROWTH_MONTHLY_PRICE_ID: 'price_growth_month',
    STRIPE_DOCTOR_GROWTH_ANNUAL_PRICE_ID: 'not-a-price',
    STRIPE_DOCTOR_DONE_FOR_YOU_MONTHLY_PRICE_ID: '  price_dfy_month  ',
  } as NodeJS.ProcessEnv
  assert.equal(upgradePriceId('growth', 'monthly', env), 'price_growth_month')
  assert.equal(upgradePriceId('growth', 'annual', env), '')
  assert.equal(upgradePriceId('done_for_you', 'monthly', env), 'price_dfy_month')
  assert.equal(upgradePriceId('done_for_you', 'annual', env), '')
  assert.deepEqual(upgradeCheckoutReady(env), {
    member: { monthly: false, annual: false },
    growth: { monthly: true, annual: false },
    done_for_you: { monthly: true, annual: false },
  })
  assert.equal(UPGRADE_PRICE_ENV.done_for_you.annual, 'STRIPE_DOCTOR_DONE_FOR_YOU_ANNUAL_PRICE_ID')
})

test('checkout fields point at the configured price and never build a price inline', () => {
  const fields = upgradeCheckoutFields({
    plan: 'growth',
    billing: 'monthly',
    priceId: 'price_growth_month',
    userId: 'user-1',
    siteUrl: 'https://neurochiro.co/',
  })
  assert.equal(fields.mode, 'subscription')
  assert.deepEqual(fields.line_items, [{ price: 'price_growth_month', quantity: 1 }])
  assert.equal('price_data' in fields, false)
  assert.equal(fields.metadata.plan, 'growth')
  assert.equal(fields.metadata.type, 'doctor_membership_plan')
  assert.equal(fields.metadata.userId, 'user-1')
  assert.equal(fields.subscription_data.metadata.plan, 'growth')
  assert.equal(fields.success_url, 'https://neurochiro.co/doctor/dashboard?upgraded=true')
  assert.equal(fields.cancel_url, 'https://neurochiro.co/pricing/doctors?checkout=canceled')

  const guest = upgradeCheckoutFields({
    plan: 'done_for_you',
    billing: 'annual',
    priceId: 'price_dfy_year',
    userId: null,
    siteUrl: 'https://neurochiro.co',
  })
  assert.equal('userId' in guest.metadata, false)
  assert.match(guest.success_url, /get-started/)
  assert.equal('currency' in fields, false)

  const canada = upgradeCheckoutFields({
    plan: 'member',
    billing: 'monthly',
    priceId: 'price_member_month',
    userId: 'user-1',
    siteUrl: 'https://neurochiro.co',
    currency: 'CAD',
  })
  assert.equal(canada.currency, 'cad')
  assert.equal(canada.metadata.currency, 'cad')
  assert.equal(canada.line_items[0]?.price, 'price_member_month')
})

test('webhook plan recording prefers the new prices and leaves other products alone', () => {
  const env = {
    NODE_ENV: 'test',
    STRIPE_DOCTOR_GROWTH_MONTHLY_PRICE_ID: 'price_growth_month',
    STRIPE_DOCTOR_DONE_FOR_YOU_ANNUAL_PRICE_ID: 'price_dfy_year',
  } as NodeJS.ProcessEnv
  assert.equal(planFromPriceId('price_member_month', { ...env, STRIPE_DOCTOR_MEMBER_MONTHLY_PRICE_ID: 'price_member_month' }), 'member')
  assert.equal(planFromPriceId('price_growth_month', env), 'growth')
  assert.equal(planFromPriceId('price_dfy_year', env), 'done_for_you')
  assert.equal(planFromPriceId('price_old_pro', env), null)
  assert.equal(planToRecord({
    metadataPlan: 'growth',
    metadataType: 'doctor_membership_plan',
    doctorMembershipCheckout: true,
  }, env), 'growth')
  assert.equal(planToRecord({
    priceId: 'price_dfy_year',
    doctorMembershipCheckout: true,
  }, env), 'done_for_you')
  assert.equal(planToRecord({ doctorMembershipCheckout: true }, env), 'member')
  assert.equal(planToRecord({
    metadataType: 'neurochiro_tv',
    doctorMembershipCheckout: true,
  }, env), null)
  assert.equal(planToRecord({
    metadataType: 'seminar_package',
    metadataPlan: 'growth',
  }, env), null)
  assert.equal(planToRecord({ metadataRole: 'student', doctorMembershipCheckout: true }, env), null)
  assert.equal(planToRecord({ metadataType: 'doctor_membership_plan' }, env), null)
  assert.equal(planToRecord({
    metadataType: 'doctor_membership',
    metadataPlan: 'growth',
    priceId: 'price_growth_month',
  }, env), 'growth')
  assert.equal(planToRecord({
    metadataType: 'doctor_membership',
    metadataPlan: 'done_for_you',
  }, env), 'done_for_you')
  assert.equal(planToRecord({
    metadataType: 'doctor_membership',
    metadataPlan: 'member',
    priceId: 'price_member_month',
  }, { ...env, STRIPE_DOCTOR_MEMBER_MONTHLY_PRICE_ID: 'price_member_month' }), 'member')
})

test('application picker prices come from the configured Stripe price ids', () => {
  const env = {
    NODE_ENV: 'test',
    STRIPE_DOCTOR_MEMBER_MONTHLY_PRICE_ID: 'price_member_month',
    STRIPE_DOCTOR_MEMBER_ANNUAL_PRICE_ID: 'price_member_year',
    STRIPE_DOCTOR_GROWTH_MONTHLY_PRICE_ID: 'price_growth_month',
    STRIPE_DOCTOR_GROWTH_ANNUAL_PRICE_ID: 'price_growth_year',
    STRIPE_DOCTOR_DONE_FOR_YOU_MONTHLY_PRICE_ID: 'price_dfy_month',
    STRIPE_DOCTOR_DONE_FOR_YOU_ANNUAL_PRICE_ID: 'price_dfy_year',
  } as NodeJS.ProcessEnv
  const offers = publicTierOffers(env)
  assert.deepEqual(offers.map((offer) => [offer.tier, offer.monthlyLabel, offer.annualLabel, offer.monthlyAvailable, offer.annualAvailable]), [
    ['member', '$99/mo', '$990/yr', true, true],
    ['growth', '$249/mo', '$2,490/yr', true, true],
    ['done_for_you', '$499/mo', '$4,990/yr', true, true],
  ])
  const canada = publicTierOffers(env, 'CAD')
  assert.deepEqual(canada.map((offer) => [offer.monthlyLabel, offer.annualLabel]), [
    ['CA$139/mo', 'CA$1,390/yr'],
    ['CA$359/mo', 'CA$3,590/yr'],
    ['CA$719/mo', 'CA$7,190/yr'],
  ])
  const uk = publicTierOffers(env, 'GBP')
  assert.deepEqual(uk.map((offer) => offer.monthlyLabel), ['£79/mo', '£199/mo', '£389/mo'])
  assert.equal(uk[0]?.annualLabel, '£790/yr')
  assert.equal(uk[2]?.annualLabel, '£3,890/yr')
  assert.equal(offers[1]?.highlights[0], 'Everything in Member')
  assert.equal(offers[2]?.highlights[0], 'Everything in Growth')
  const copy = offers.flatMap((offer) => [offer.name, offer.summary, ...offer.highlights]).join('\n')
  assert.equal(copy.includes('\u2014'), false)
  assert.equal(copy.includes('\u2013'), false)
  assert.equal(/neurochirodirectory\.com/i.test(copy), false)
  assert.equal(/\bdirectory\b/i.test(copy), false)
})

test('a missing membership_plan column is ignored, other column errors are not', () => {
  assert.equal(isMissingMembershipPlanColumn({ code: '42703', message: 'column "membership_plan" does not exist' }), true)
  assert.equal(isMissingMembershipPlanColumn({ code: 'PGRST204', message: "Could not find the 'membership_plan' column of 'doctors' in the schema cache" }), true)
  assert.equal(isMissingMembershipPlanColumn({ code: '42703', message: '' }), true)
  assert.equal(isMissingMembershipPlanColumn({ code: '42703', message: 'column "paid_at" does not exist' }), false)
  assert.equal(isMissingMembershipPlanColumn(null), false)
})

test('portal headline keeps the existing price and adds the level', () => {
  assert.equal(membershipHeadline({
    isFounder: false,
    priceLabel: '$99/mo',
    accessTier: 'pro',
    plan: 'member',
  }), 'Member, $99/mo')
  assert.equal(membershipHeadline({
    isFounder: true,
    priceLabel: null,
    accessTier: 'pro',
    plan: 'member',
  }), 'Founding member')
  assert.equal(membershipHeadline({
    isFounder: true,
    priceLabel: null,
    accessTier: 'pro',
    plan: 'growth',
  }), 'Founding member, Growth')
  assert.equal(membershipHeadline({
    isFounder: false,
    priceLabel: null,
    accessTier: 'free',
    plan: null,
  }), 'Free')
})

test('member price copy stays on the configured price when the price id is set', () => {
  const after = Date.parse('2026-12-16T12:00:00Z')
  const unset = usdMemberPriceCopy({ NODE_ENV: 'test' }, after)
  assert.equal(unset.monthlyLong, '$199 per month')
  assert.equal(unset.configured, false)
  const set = usdMemberPriceCopy({
    NODE_ENV: 'test',
    STRIPE_DOCTOR_MEMBER_MONTHLY_PRICE_ID: 'price_member_month',
    STRIPE_DOCTOR_MEMBER_ANNUAL_PRICE_ID: 'price_member_year',
  }, after)
  assert.equal(set.monthlyLong, '$99 per month')
  assert.equal(set.annualLong, '$990 per year')
  assert.equal(set.monthlySlash, '$99/month')
  assert.equal(set.configured, true)
})

test('public membership copy stays calm and on neurochiro.co', () => {
  const copy = publicMembershipCopy().join('\n')
  assert.equal(copy.includes('\u2014'), false)
  assert.equal(copy.includes('\u2013'), false)
  assert.equal(/neurochirodirectory\.com/i.test(copy), false)
  assert.equal(/community members/i.test(copy), false)
  assert.equal(/\bdirectory\b/i.test(copy), false)
  assert.match(copy, /neurochiro\.co/)
  assert.match(copy, /patients/)
  assert.equal(COMPARISON_ROWS.some((row) => row.member === 'Yes' && row.growth === 'Yes' && row.doneForYou === 'Yes'), true)
})
