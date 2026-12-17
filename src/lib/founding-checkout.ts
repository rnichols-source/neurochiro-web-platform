import { memberPriceId, type BillingCycle } from './membership-levels.ts'
import { getCountryConfig } from './country-pages.ts'

export type FoundingBilling = BillingCycle

/** On-site checkout for a founding country page. Replaces the retired Stripe payment links. */
export function foundingCheckoutPath(routeSlug: string, billing: FoundingBilling): string {
  return `/${routeSlug}/checkout?billing=${billing}`
}

export function foundingCheckoutFields(input: {
  routeSlug: string
  billing: FoundingBilling
  priceId: string
  siteUrl: string
}): {
  mode: 'subscription'
  line_items: { price: string; quantity: number }[]
  success_url: string
  cancel_url: string
  currency: string
  metadata: Record<string, string>
  subscription_data: { metadata: Record<string, string> }
} | null {
  const config = getCountryConfig(input.routeSlug)
  if (!config || !input.priceId) return null
  const site = input.siteUrl.replace(/\/$/, '')
  const currency = config.currency.toLowerCase()
  const metadata: Record<string, string> = {
    type: 'doctor_membership',
    plan: 'member',
    billing: input.billing,
    currency,
    source: config.source,
    priceId: input.priceId,
  }
  return {
    mode: 'subscription',
    line_items: [{ price: input.priceId, quantity: 1 }],
    success_url: `${site}${config.welcomePath}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/${input.routeSlug}`,
    currency,
    metadata,
    subscription_data: { metadata: { ...metadata } },
  }
}

export function foundingMemberPriceId(billing: FoundingBilling, env: NodeJS.ProcessEnv = process.env): string {
  return memberPriceId(billing, env)
}
