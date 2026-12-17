import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { checkoutConsentParams } from '@/lib/membership-agreement/checkout-consent'
import { AGREEMENT_VERSION } from '@/lib/membership-agreement/text'
import { getCountryConfig } from '@/lib/country-pages'
import { foundingCheckoutFields, foundingMemberPriceId, type FoundingBilling } from '@/lib/founding-checkout'

export const dynamic = 'force-dynamic'

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

export async function GET(req: Request, context: { params: Promise<{ countrySlug: string }> }) {
  const { countrySlug } = await context.params
  const config = getCountryConfig(countrySlug)
  const back = new URL(`/${countrySlug}`, siteUrl())
  if (!config) return NextResponse.redirect(new URL('/', siteUrl()))

  const billingParam = new URL(req.url).searchParams.get('billing')
  const billing: FoundingBilling = billingParam === 'annual' ? 'annual' : 'monthly'
  const priceId = foundingMemberPriceId(billing)
  const fields = priceId ? foundingCheckoutFields({ routeSlug: countrySlug, billing, priceId, siteUrl: siteUrl() }) : null
  if (!fields) {
    back.searchParams.set('checkout', 'unavailable')
    return NextResponse.redirect(back)
  }

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      ...checkoutConsentParams(billing),
      ...fields,
      metadata: {
        ...fields.metadata,
        agreement_terms_version: AGREEMENT_VERSION,
      },
      subscription_data: {
        metadata: {
          ...fields.subscription_data.metadata,
          agreement_terms_version: AGREEMENT_VERSION,
        },
      },
    })
    if (session.url) return NextResponse.redirect(session.url)
  } catch (error) {
    console.error('[founding checkout]', error instanceof Error ? error.name : 'error')
  }
  back.searchParams.set('checkout', 'unavailable')
  return NextResponse.redirect(back)
}
