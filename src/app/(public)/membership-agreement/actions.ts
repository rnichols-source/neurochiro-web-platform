'use server'

import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { stripe, PLANS } from '@/lib/stripe'
import { activeUsdDoctorPlan, newUsdPaymentLink } from '@/lib/pricing'
import { paymentLinkWithAgreement, AGREEMENT_REF_PREFIX } from '@/lib/membership-agreement/links'
import { signAgreement } from '@/lib/membership-agreement/sign'
import { AGREEMENT_VERSION, COMMITMENT_MONTHS, type AgreementPlan } from '@/lib/membership-agreement/text'

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

function usPriceLabel(plan: AgreementPlan): string {
  const rate = activeUsdDoctorPlan()
  return plan === 'monthly' ? rate.perMonthLong : rate.perYearLong
}

async function signedInDoctor(): Promise<{ userId: string; doctorId: string | null; isPro: boolean } | null> {
  try {
    const supabase = createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null
    const { data: doctor } = await createAdminClient()
      .from('doctors')
      .select('id, membership_tier')
      .eq('user_id', user.id)
      .maybeSingle()
    return { userId: user.id, doctorId: doctor?.id || null, isPro: doctor?.membership_tier === 'pro' }
  } catch {
    return null
  }
}

/**
 * Sign, email the signed copy, then hand back where to pay.
 * Signed-in doctor: our own Stripe Checkout Session, carrying the agreement id in metadata.
 * Anyone else: the $199 or $1,990 Payment Link with client_reference_id=agr_<id>.
 */
export async function signAndContinue(input: { plan: AgreementPlan; agreement: unknown; source?: string }): Promise<{ error?: string; url?: string }> {
  const plan: AgreementPlan = input.plan === 'annual' ? 'annual' : 'monthly'
  const who = await signedInDoctor()
  if (who?.isPro) return { error: 'You are already a NeuroChiro member. There is nothing to pay here.' }

  const signed = await signAgreement({
    raw: input.agreement,
    plan,
    source: who ? 'upgrade' : 'agreement_page',
    currency: 'USD',
    priceLabel: usPriceLabel(plan),
    userId: who?.userId || null,
    doctorId: who?.doctorId || null,
  })
  if ('error' in signed) return { error: signed.error }
  const agreement = signed.agreement

  if (who) {
    const priceId = plan === 'annual' ? PLANS.doctor.annual.priceId : PLANS.doctor.monthly.priceId
    if (!priceId) return { error: 'Checkout is not set up yet. Please email support@neurochirodirectory.com.' }
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [{ price: priceId, quantity: 1 }],
        customer_email: agreement.email,
        client_reference_id: `${AGREEMENT_REF_PREFIX}${agreement.id}`,
        success_url: `${siteUrl()}/doctor/dashboard?upgraded=true`,
        cancel_url: `${siteUrl()}/doctor/billing?canceled=true`,
        metadata: { userId: who.userId, planId: priceId, tier: 'pro', agreementId: agreement.id },
        subscription_data: {
          metadata: {
            userId: who.userId,
            tier: 'pro',
            agreement_id: agreement.id,
            agreement_version: AGREEMENT_VERSION,
            commitment_months: String(plan === 'monthly' ? COMMITMENT_MONTHS : 0),
          },
        },
      })
      if (!session.url) return { error: 'Checkout did not open. Please try again.' }
      return { url: session.url }
    } catch (error) {
      console.error('[membership-agreement] checkout failed', error instanceof Error ? error.name : 'error')
      return { error: 'Checkout did not open. Your signature is saved. Please try again.' }
    }
  }

  const link = newUsdPaymentLink(plan)
  if (!link) return { error: 'Checkout is not set up yet. Please email support@neurochirodirectory.com.' }
  return { url: paymentLinkWithAgreement(link, agreement.id, agreement.email) }
}
