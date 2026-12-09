'use server'

import { headers } from 'next/headers'
import { stripe } from '@/lib/stripe'
import { checkoutLineItems } from '@/lib/tv/price-ids'
import { freshFoundingState } from '@/lib/tv/founding-count'
import { checkoutClosedMessage, checkoutIsOpen } from '@/lib/tv/checkout-window'
import { TV_CONTACT_EMAIL } from '@/lib/tv/contact'
import { sendMemberFlagEmail, sendWaitlistFallbackEmail } from '@/lib/tv/emails'
import { clampScreens, DEFAULT_TV_BILLING, isBilling, isTier, TIER_LABEL, TV_MEMBER_SWITCH_DAYS, TV_METADATA_TYPE, tvQuote, type TvAudience, type TvBilling } from '@/lib/tv/plans'
import { upsertWaitlist } from '@/lib/tv/waitlist-store'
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

/** There is no free trial. The first invoice is the first month or year plus the one-time setup or build fee.
 *  Checkout is refused until January 1, 2027 at 00:00 America/New_York (or NEUROCHIRO_TV_CHECKOUT_OPENS_AT). */
export async function startTvCheckout(input: { tier: string; screens: number; email?: string; billing?: string }): Promise<TvCheckoutResult> {
  if (!checkoutIsOpen()) return { error: checkoutClosedMessage() }
  if (!isTier(input.tier)) return { error: 'Pick a plan first.' }
  const billing: TvBilling = isBilling(input.billing) ? input.billing : DEFAULT_TV_BILLING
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
  // The first 50 offices, members and non-members together, get the founding price for their audience while spots
  // remain (re-counted from Stripe right now, never from a cached page).
  const founding = (await freshFoundingState()).open
  const quote = tvQuote({ tier: input.tier, audience, screens, founding, billing })
  const meta: Record<string, string> = {
    type: TV_METADATA_TYPE,
    tier: quote.tier,
    billing: quote.billing,
    audience,
    screens: String(quote.screens),
    // NeuroChiro TV has no 6-month membership commitment.
    commitment_months: '0',
    ...(founding ? { founding: '1' } : {}),
    // A non-member who joins NeuroChiro by this date moves to the member price (the member founding price if they hold a founding spot).
    ...(audience === 'nonmember' ? { member_switch_until: new Date(Date.now() + TV_MEMBER_SWITCH_DAYS * 86_400_000).toISOString().slice(0, 10) } : {}),
  }
  const base = await siteBase()
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: await checkoutLineItems(quote),
      // A founding checkout holds its spot for 31 minutes (Stripe's minimum is 30), then the spot is released.
      ...(founding ? { expires_at: Math.floor(Date.now() / 1000) + 31 * 60 } : {}),
      // Always a fresh Stripe customer, so NeuroChiro TV never touches a membership subscription or billing page.
      ...(email ? { customer_email: email } : {}),
      billing_address_collection: 'auto',
      shipping_address_collection: { allowed_countries: ['US'] },
      phone_number_collection: { enabled: true },
      subscription_data: { metadata: meta, description: `NeuroChiro TV ${TIER_LABEL[quote.tier]}${founding ? ' (founding price)' : ''}, ${quote.screens} TV${quote.screens === 1 ? '' : 's'}` },
      metadata: { ...meta, ...(userId ? { userId } : {}), ...(doctorId ? { doctorId } : {}), ...(viewer.practiceName ? { practiceName: viewer.practiceName.slice(0, 200) } : {}), ...(viewer.name ? { contactName: viewer.name.slice(0, 200) } : {}) },
      custom_text: {
        shipping_address: { message: 'Your NeuroChiro TV player box ships here. Use your office address.' },
        submit: { message: `Your first payment is the first ${quote.billing === 'annual' ? 'year' : 'month'} plus the one-time fee shown above. After payment you will get a short setup form for your practice details.` },
      },
      success_url: `${base}/tv/welcome?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/tv?canceled=1#pricing`,
    })
    if (!session.url) return { error: 'Checkout did not start. Try again.' }
    return { url: session.url }
  } catch (error) {
    console.error('[neurochiro-tv] checkout failed', error instanceof Error ? error.message : 'error')
    return { error: 'Checkout did not start. Try again, or email drray@neurochirodirectory.com.' }
  }
}


const waitlistLimit = rateLimit('tv-waitlist', { maxRequests: 8, windowMs: 60_000 })
const flagLimit = rateLimit('tv-member-flag', { maxRequests: 5, windowMs: 60_000 })

function cleanText(value: unknown, max = 200): string | null {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
  return text && text.length <= max ? text : text ? text.slice(0, max) : null
}

/** Pre-launch waitlist. Hidden after checkout opens. Dedupes by email. Falls back to an email to Dr. Ray if the table is missing. */
export async function joinTvWaitlist(input: { email: string; name?: string; practice?: string; tierInterest?: string }): Promise<{ ok: true; already: boolean } | { error: string }> {
  if (checkoutIsOpen()) return { error: 'Checkout is open. You can pick a plan on this page.' }
  if (await limited(waitlistLimit)) return { error: 'Too many tries. Wait a minute and try again.' }
  const email = cleanEmail(input.email)
  if (!email) return { error: 'Enter a valid email.' }
  const isMember = Boolean(await memberByEmail(email))
  const saved = await upsertWaitlist({
    email,
    name: cleanText(input.name, 120),
    practice: cleanText(input.practice, 120),
    tierInterest: input.tierInterest,
    isMember,
  })
  if ('missingTable' in saved) {
    const sent = await sendWaitlistFallbackEmail({
      email,
      name: cleanText(input.name, 120),
      practice: cleanText(input.practice, 120),
      tierInterest: isTier(input.tierInterest) ? input.tierInterest : null,
      isMember,
    })
    if (!sent) return { error: `We could not save that just now. Email ${TV_CONTACT_EMAIL} and we will add you.` }
    return { ok: true, already: false }
  }
  if ('error' in saved) return { error: `We could not save that just now. Email ${TV_CONTACT_EMAIL} and we will add you.` }
  return { ok: true, already: !saved.created }
}

/** A visitor says they are a member but the email check missed. Notifies Dr. Ray. Does not start checkout or charge anyone. */
export async function flagTvMemberCheck(input: { email: string; name?: string; note?: string }): Promise<{ ok: true } | { error: string }> {
  if (await limited(flagLimit)) return { error: 'Too many tries. Wait a minute and try again.' }
  const email = cleanEmail(input.email)
  if (!email) return { error: 'Enter the email you tried.' }
  const sent = await sendMemberFlagEmail({
    email,
    name: cleanText(input.name, 120),
    note: cleanText(input.note, 500),
  })
  if (!sent) return { error: `We could not send that. Email ${TV_CONTACT_EMAIL} and we will sort it out.` }
  return { ok: true }
}
