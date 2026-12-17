import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { approveApplication, declineApplication, type ApplicationRecord, type BillingPort, type ChargeResult } from './decide.ts'
import { ONBOARDING_VIDEOS_URL } from '../onboarding-videos/config.ts'
import { membershipTierForStripeStatus } from './membership.ts'
import { doctorSignupStatus } from './signup.ts'
import { doctorJoinCtaLabel, doctorJoinHomeLine, doctorJoinMenuLabel } from './flag.ts'

const NOW = '2026-11-04T16:00:00.000Z'

function application(overrides: Partial<ApplicationRecord> = {}): ApplicationRecord {
  return {
    id: 'app-1',
    doctorId: 'doc-1',
    userId: 'user-1',
    status: 'under_review',
    plan: 'monthly',
    stripePriceId: 'price_usd_monthly',
    stripeCustomerId: 'cus_123',
    stripePaymentMethodId: 'pm_123',
    stripeSubscriptionId: null,
    cardOnFile: true,
    chargeAttempt: 0,
    email: 'ada@example.com',
    firstName: 'Ada',
    lastName: 'Lovelace',
    profileUrl: 'https://neurochiro.co/directory/ada-lovelace',
    mobileE164: '+18645550100',
    smsConsent: true,
    priceLabel: '$99 per month',
    checklistAnswers: {
      practiceApproach: 'We focus on the nervous system and how the body adapts.',
      heardAbout: 'Instagram',
      techniques: 'Toggle',
      usesNervousSystemScans: false,
      scanTypes: '',
      yearsInPractice: 8,
      officeAddress: '123 Main Street',
      city: 'Greenville',
      country: 'US',
    },
    ...overrides,
  }
}

function billing(result: ChargeResult | Error): { port: BillingPort; calls: string[]; metadata: Record<string, string>[]; currencies: Array<string | undefined> } {
  const calls: string[] = []
  const metadata: Record<string, string>[] = []
  const currencies: Array<string | undefined> = []
  const port: BillingPort = {
    async createSubscription(input) {
      calls.push(`create:${input.idempotencyKey}:${input.priceId}`)
      metadata.push(input.metadata)
      currencies.push(input.currency)
      if (result instanceof Error) throw result
      return result
    },
    async detachPaymentMethod(id) {
      calls.push(`detach:${id}`)
    },
  }
  return { port, calls, metadata, currencies }
}

describe('approve a doctor application', () => {
  it('starts the membership, publishes the listing, and emails the onboarding link', async () => {
    const { port, calls, metadata, currencies } = billing({
      subscriptionId: 'sub_123',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
      amountLabel: '$99.00',
    })
    const decision = await approveApplication(application(), port, NOW, 'Looks like a fit')
    assert.equal(decision.ok, true)
    assert.equal(decision.charged, true)
    assert.equal(decision.doctor?.is_approved, true)
    assert.equal(decision.doctor?.verification_status, 'verified')
    assert.equal(decision.doctor?.membership_tier, 'pro')
    assert.equal(decision.doctor?.paid_at, NOW)
    assert.equal(decision.application?.status, 'approved')
    assert.equal(decision.application?.stripe_subscription_id, 'sub_123')
    assert.equal(decision.email?.to, 'ada@example.com')
    assert.match(decision.email?.html || '', new RegExp(ONBOARDING_VIDEOS_URL.replace(/[.]/g, '\\.')))
    assert.deepEqual(calls, ['create:doctor-app-sub-app-1-0:price_usd_monthly'])
    assert.equal(currencies[0], undefined)
    assert.equal(metadata[0]?.plan, 'member')
    assert.equal(metadata[0]?.priceId, 'price_usd_monthly')
    assert.equal(metadata[0]?.type, 'doctor_membership')
    assert.equal(decision.doctor?.membership_plan, 'member')
    assert.match(decision.email?.html || '', /Your Member membership, monthly, has started \(\$99\.00\)/)
    assert.doesNotMatch(decision.email?.html || '', /\$199/)
  })

  it('charges the growth or done for you price saved on the application', async () => {
    const growth = billing({
      subscriptionId: 'sub_growth',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
      amountLabel: '$2,490.00',
    })
    const growthDecision = await approveApplication(application({
      plan: 'annual',
      membershipPlan: 'growth',
      stripePriceId: 'price_growth_year',
      priceLabel: '$2,490 per year',
    }), growth.port, NOW, '')
    assert.equal(growthDecision.ok, true)
    assert.equal(growthDecision.doctor?.membership_plan, 'growth')
    assert.equal(growth.metadata[0]?.plan, 'growth')
    assert.equal(growth.metadata[0]?.billing, 'annual')
    assert.equal(growth.metadata[0]?.priceId, 'price_growth_year')
    assert.match(growthDecision.email?.html || '', /Your Growth membership, annual, has started \(\$2,490\.00\)/)

    const done = billing({
      subscriptionId: 'sub_dfy',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
      amountLabel: '$499.00',
    })
    const doneDecision = await approveApplication(application({
      plan: 'monthly',
      membershipPlan: 'done_for_you',
      stripePriceId: 'price_dfy_month',
      priceLabel: '$499 per month',
    }), done.port, NOW, '')
    assert.equal(doneDecision.doctor?.membership_plan, 'done_for_you')
    assert.equal(done.metadata[0]?.plan, 'done_for_you')
    assert.equal(done.metadata[0]?.priceId, 'price_dfy_month')
    assert.match(doneDecision.email?.html || '', /Your Done For You membership, monthly, has started \(\$499\.00\)/)
    assert.doesNotMatch(doneDecision.email?.html || '', /\$99/)
    assert.doesNotMatch(doneDecision.email?.html || '', /\$199/)

    const canada = billing({
      subscriptionId: 'sub_cad',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
      amountLabel: 'CA$139.00',
    })
    const canadaDecision = await approveApplication(application({
      currency: 'CAD',
      priceLabel: 'CA$139.00 per month',
    }), canada.port, NOW, '')
    assert.equal(canada.currencies[0], 'cad')
    assert.equal(canada.metadata[0]?.priceId, 'price_usd_monthly')
    assert.match(canadaDecision.email?.html || '', /CA\$139\.00/)
    assert.equal(canadaDecision.doctor?.membership_plan, 'member')
  })

  it('keeps the listing hidden and emails a Stripe confirmation link when the bank needs a step', async () => {
    const { port, calls } = billing({
      subscriptionId: 'sub_sca',
      status: 'incomplete',
      hostedInvoiceUrl: 'https://invoice.stripe.com/i/test',
      paymentState: 'requires_action',
    })
    const decision = await approveApplication(application(), port, NOW, '')
    assert.equal(decision.ok, true)
    assert.equal(decision.charged, false)
    assert.equal(decision.doctor?.verification_status, 'hidden')
    assert.equal(decision.doctor?.is_approved, false)
    assert.equal(decision.doctor?.membership_tier, undefined)
    assert.equal(decision.application?.status, 'needs_action')
    assert.match(decision.email?.html || '', /invoice\.stripe\.com/)
    assert.match(decision.email?.html || '', /doctor\/welcome-videos/)
    assert.doesNotMatch(decision.email?.html || '', /calendly\.com\/drray-neurochirodirectory\/neurochiro-onboarding-call/)
    assert.match(decision.sms?.body || '', /invoice\.stripe\.com/)
    assert.equal(calls.length, 1)
  })

  it('does not publish when the card is declined', async () => {
    const { port, calls } = billing({
      subscriptionId: 'sub_fail',
      status: 'incomplete',
      hostedInvoiceUrl: null,
      paymentState: 'failed',
      errorMessage: 'The card was declined.',
    })
    const decision = await approveApplication(application(), port, NOW, '')
    assert.equal(decision.ok, false)
    assert.equal(decision.doctor?.verification_status, 'hidden')
    assert.equal(decision.doctor?.is_approved, false)
    assert.equal(decision.doctor?.stripe_subscription_id, null)
    assert.equal((decision.email?.html || '').includes('buy.stripe.com'), false)
    assert.match(decision.email?.html || '', /doctor\/apply\?step=3/)
    assert.match(decision.sms?.body || '', /doctor\/apply\?step=3/)
    assert.equal((decision.sms?.body || '').includes('buy.stripe.com'), false)
    assert.equal(decision.charged, false)
    assert.equal(decision.application?.status, 'needs_action')
    assert.equal(decision.application?.stripe_subscription_id, null)
    assert.equal(decision.application?.charge_attempt, 1)
    assert.equal(calls.length, 1)
  })

  it('does not link a voided invoice or the USD payment link when the charge fails', async () => {
    const { port } = billing({
      subscriptionId: 'sub_void',
      status: 'incomplete',
      hostedInvoiceUrl: 'https://invoice.stripe.com/i/voided',
      paymentState: 'failed',
      errorMessage: 'The card was declined.',
    })
    const decision = await approveApplication(application(), port, NOW, '')
    assert.equal((decision.email?.html || '').includes('invoice.stripe.com'), false)
    assert.equal((decision.email?.html || '').includes('buy.stripe.com'), false)
    assert.match(decision.email?.html || '', /https:\/\/neurochiro\.co\/doctor\/apply\?step=3/)
    assert.equal(decision.application?.status, 'needs_action')
  })

  it('does not create a second subscription after approval', async () => {
    const { port, calls } = billing({
      subscriptionId: 'sub_again',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
    })
    const decision = await approveApplication(application({
      status: 'approved',
      stripeSubscriptionId: 'sub_123',
    }), port, NOW, '')
    assert.equal(decision.ok, true)
    assert.equal(decision.charged, false)
    assert.equal(decision.doctor, null)
    assert.deepEqual(calls, [])
  })

  it('approves a payment-link signup without charging again', async () => {
    const { port, calls } = billing({
      subscriptionId: 'sub_should_not_exist',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
    })
    const decision = await approveApplication(application({
      paymentReceived: true,
      stripeSubscriptionId: 'sub_paid',
      stripePaymentMethodId: null,
      cardOnFile: false,
    }), port, NOW, '')
    assert.equal(decision.ok, true)
    assert.equal(decision.charged, true)
    assert.equal(decision.doctor?.verification_status, 'verified')
    assert.equal(decision.doctor?.paid_at, NOW)
    assert.deepEqual(calls, [])
  })

  it('refuses to approve when there is no card', async () => {
    const { port, calls } = billing({
      subscriptionId: 'sub_nope',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
    })
    const decision = await approveApplication(application({ cardOnFile: false, stripePaymentMethodId: null }), port, NOW, '')
    assert.equal(decision.ok, false)
    assert.equal(decision.doctor, null)
    assert.deepEqual(calls, [])
  })
})

describe('decline a doctor application', () => {
  it('hides the listing, removes the card, and does not charge', async () => {
    const { port, calls } = billing({
      subscriptionId: 'sub_should_not_exist',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
    })
    const decision = await declineApplication(application(), port, NOW, 'Not a nervous system practice')
    assert.equal(decision.ok, true)
    assert.equal(decision.charged, false)
    assert.equal(decision.detached, true)
    assert.equal(decision.doctor?.verification_status, 'hidden')
    assert.equal(decision.doctor?.is_approved, false)
    assert.equal(decision.application?.status, 'declined')
    assert.equal(decision.application?.card_on_file, false)
    assert.equal(decision.application?.stripe_payment_method_id, null)
    assert.match(decision.email?.html || '', /not charged/i)
    assert.deepEqual(calls, ['detach:pm_123'])
  })

  it('is safe to decline twice', async () => {
    const { port, calls } = billing({
      subscriptionId: 'sub_no',
      status: 'active',
      hostedInvoiceUrl: null,
      paymentState: 'paid',
    })
    const decision = await declineApplication(application({ status: 'declined' }), port, NOW, '')
    assert.equal(decision.ok, true)
    assert.equal(decision.email, null)
    assert.deepEqual(calls, [])
  })
})

describe('subscription status and the signup flag', () => {
  it('maps active and past_due to pro, and canceled to free', () => {
    assert.equal(membershipTierForStripeStatus('active'), 'pro')
    assert.equal(membershipTierForStripeStatus('past_due'), 'pro')
    assert.equal(membershipTierForStripeStatus('canceled'), 'free')
    assert.equal(membershipTierForStripeStatus('incomplete'), null)
  })

  it('hides a new signup only when the application flag is on', () => {
    assert.equal(doctorSignupStatus({ APPLICATION_FLOW_ENABLED: 'true' } as unknown as NodeJS.ProcessEnv), 'hidden')
    assert.equal(doctorSignupStatus({} as unknown as NodeJS.ProcessEnv), 'pending')
    assert.equal(doctorSignupStatus({ APPLICATION_FLOW_ENABLED: 'false' } as unknown as NodeJS.ProcessEnv), 'pending')
    assert.equal(doctorSignupStatus({ VERCEL_ENV: 'preview' } as unknown as NodeJS.ProcessEnv), 'hidden')
    assert.equal(doctorSignupStatus({ VERCEL_ENV: 'preview', APPLICATION_FLOW_ENABLED: 'false' } as unknown as NodeJS.ProcessEnv), 'pending')
    assert.equal(doctorSignupStatus({ VERCEL_ENV: 'production' } as unknown as NodeJS.ProcessEnv), 'pending')
  })

  it('switches the public join wording with the same flag', () => {
    const on = { APPLICATION_FLOW_ENABLED: 'true' } as unknown as NodeJS.ProcessEnv
    const off = { APPLICATION_FLOW_ENABLED: 'false' } as unknown as NodeJS.ProcessEnv
    assert.equal(doctorJoinCtaLabel(on), 'Apply to join')
    assert.equal(doctorJoinMenuLabel(on), 'Apply to join')
    assert.equal(doctorJoinHomeLine(on), 'Are you a nervous system chiropractor? Apply to join')
    assert.equal(doctorJoinCtaLabel(off), 'Join as a doctor')
    assert.equal(doctorJoinMenuLabel(off), 'Join NeuroChiro')
    assert.equal(doctorJoinHomeLine({} as unknown as NodeJS.ProcessEnv), 'Are you a nervous system chiropractor? Join NeuroChiro')
  })
})
