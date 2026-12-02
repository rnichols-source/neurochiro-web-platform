import type { AgreementPlan } from './text.ts'

/** Public, read-only copy of the agreement. Safe to link from Stripe Checkout and from emails. */
export const AGREEMENT_PUBLIC_URL = 'https://neurochiro.co/membership-agreement'

/** Stored on the Checkout Session and subscription so the payment shows which agreement text was linked. */
export const CHECKOUT_TERMS_METADATA_KEY = 'agreement_terms_version'

/** "I agree to ..." line shown by Stripe next to the terms checkbox. */
export function termsAcceptanceMessage(plan: AgreementPlan): string {
  const commitment = plan === 'monthly' ? ' The monthly plan has a 6-month minimum commitment.' : ''
  return `I agree to the [NeuroChiro Pro Membership Agreement](${AGREEMENT_PUBLIC_URL}).${commitment}`
}

/** Plain note shown under the pay button. Works without any Stripe Dashboard setting. */
export function submitNote(plan: AgreementPlan): string {
  const commitment = plan === 'monthly'
    ? 'Your monthly plan has a 6-month minimum commitment, then it goes month to month. '
    : 'Your annual plan renews each year. '
  return `${commitment}By subscribing you agree to the NeuroChiro Pro Membership Agreement: [neurochiro.co/membership-agreement](${AGREEMENT_PUBLIC_URL}). After you pay, you will sign it from the link in your welcome email.`
}

/** True when the Stripe terms-of-service checkbox is switched on for new Checkout Sessions. */
export function termsCheckboxEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.MEMBERSHIP_CHECKOUT_TERMS === 'true'
}

export type CheckoutConsentParams = {
  custom_text: {
    submit: { message: string }
    terms_of_service_acceptance?: { message: string }
  }
  consent_collection?: { terms_of_service: 'required' }
}

/**
 * Params to spread into stripe.checkout.sessions.create for doctor membership checkouts.
 *
 * Always adds a note under the pay button that links to the agreement and states the 6-month commitment.
 * That needs nothing from the Stripe Dashboard, so checkout can never break because of it.
 *
 * The "I agree" checkbox (consent_collection.terms_of_service = required) is off until MEMBERSHIP_CHECKOUT_TERMS=true,
 * because Stripe rejects the session unless a Terms of service URL is set in the Dashboard first
 * (Settings, Business, Public details). Turn it on only after that URL is saved.
 */
export function checkoutConsentParams(plan: AgreementPlan, env: Record<string, string | undefined> = process.env): CheckoutConsentParams {
  const base: CheckoutConsentParams = { custom_text: { submit: { message: submitNote(plan) } } }
  if (!termsCheckboxEnabled(env)) return base
  return {
    consent_collection: { terms_of_service: 'required' },
    custom_text: {
      submit: base.custom_text.submit,
      terms_of_service_acceptance: { message: termsAcceptanceMessage(plan) },
    },
  }
}
