'use server'

import { guaranteeMode, trialDays } from '@/lib/tv/page-config'
import { headers } from 'next/headers'
import { stripe } from '@/lib/stripe'
import { checkoutLineItems, clampScreens, isBilling, isTier, TV_METADATA_TYPE, tvQuote, type TvAudience } from '@/lib/tv/plans'
import { memberByEmail, tvViewer } from '@/lib/tv/member'
import { rateLimit } from '@/lib/rate-limit'

export type TvCheckoutResult = { url: string } | { error: string }

async function siteBase(): Promise<string> {
  // Previews send buyers back to the preview, production always to neurochiro.co.
  if (process.env.VERCEL_ENV === 'production') return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') || h.get('host')
  if (host) return `${host.startsWith('localhost') ? 'http' : 'https'}://${host}`
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

function cleanEmail(value: unknown): string | null {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200 ? email : null
}

const memberCheckLimit = rateLimit('tv-member-check', { maxRequests: 10, windowMs: 60_000 })
const checkoutLimit = rateLimit('tv-checkout', { maxRequests: 10, windowMs: 60_000 })

async function limited(bucket: ReturnType<typeof rateLimit>): Promise<boolean> {
  try {
    const h = await headers()
    const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
    return !bucket.check(ip).allowed
  } catch {
    return false
  }
}

/** "Already a member?" check for signed-out visitors. Only says yes or no. */
export async function checkTvMemberEmail(email: string): Promise<{ member: boolean }> {
  if (await limited(memberCheckLimit)) return { member: false }
  const clean = cleanEmail(email)
  if (!clean) return { member: false }
  return { member: Boolean(await memberByEmail(clean)) }
}

export async function startTvCheckout(input: { tier: string; billing: string; screens: number; email?: string }): Promise<TvCheckoutResult> {
  if (!isTier(input.tier) || !isBilling(input.billing)) return { error: 'Pick a plan first.' }
  if (await limited(checkoutLimit)) return { error: 'Too many tries. Wait a minute and try again.' }
  const screens = clampScreens(input.screens)
  const viewer = await tvViewer()
  let audience: TvAudience = viewer.audience
  let email = viewer.email
  let userId = viewer.userId
  let doctorId = viewer.doctorId
  if (audience !== 'member') {
    const typed = cleanEmail(input.email)
    if (typed) {
      const match = await memberByEmail(typed)
      if (match) {
        audience = 'member'
        email = typed
        userId = match.userId
        doctorId = match.doctorId
      } else if (!email) {
        email = typed
      }
    }
  }
  const quote = tvQuote({ tier: input.tier, billing: input.billing, audience, screens })
  const meta: Record<string, string> = {
    type: TV_METADATA_TYPE,
    tier: quote.tier,
    billing: quote.billing,
    audience,
    screens: String(quote.screens),
    // NeuroChiro TV has no 6-month membership commitment.
    commitment_months: '0',
  }
  const base = await siteBase()
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: checkoutLineItems(quote),
      // Always a fresh Stripe customer, so NeuroChiro TV never touches a membership subscription or billing page.
      ...(email ? { customer_email: email } : {}),
      billing_address_collection: 'auto',
      shipping_address_collection: { allowed_countries: ['US'] },
      phone_number_collection: { enabled: true },
      subscription_data: { ...(trialDays(guaranteeMode()) > 0 ? { trial_period_days: trialDays(guaranteeMode()) } : {}), metadata: meta, description: `NeuroChiro TV ${quote.tier === 'custom' ? 'Custom' : 'Branded'}, ${quote.screens} TV${quote.screens === 1 ? '' : 's'}` },
      metadata: { ...meta, ...(userId ? { userId } : {}), ...(doctorId ? { doctorId } : {}), ...(viewer.practiceName ? { practiceName: viewer.practiceName.slice(0, 200) } : {}), ...(viewer.name ? { contactName: viewer.name.slice(0, 200) } : {}) },
      custom_text: {
        shipping_address: { message: 'Your NeuroChiro TV player box ships here. Use your office address.' },
        submit: { message: 'After payment you will get a short setup form for your practice details.' },
      },
      success_url: `${base}/tv/welcome?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/tv?canceled=1#pricing`,
    })
    if (!session.url) return { error: 'Checkout did not start. Try again.' }
    return { url: session.url }
  } catch (error) {
    console.error('[neurochiro-tv] checkout failed', error instanceof Error ? error.message : 'error')
    return { error: 'Checkout did not start. Try again, or email support@neurochirodirectory.com.' }
  }
}
