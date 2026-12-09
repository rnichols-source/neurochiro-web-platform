'use server'

import { headers } from 'next/headers'
import { stripe } from '@/lib/stripe'
import { checkoutLineItems, prepayCheckoutLineItems } from '@/lib/tv/price-ids'
import { isPrepayPeriod, prepaidTrialEnd, prepayCheckoutMessage, TV_PLAN_START_LABEL, TV_PLAN_STARTS_AT, TV_PREPAID_ENDS_AT, TV_PREPAID_ENDS_LABEL } from '@/lib/tv/prepay'
import { freshFoundingState } from '@/lib/tv/founding-count'
import { checkoutClosedMessage, checkoutIsOpen, TV_MEMBER_UNVERIFIED_MESSAGE } from '@/lib/tv/checkout-window'
import { TV_CONTACT_EMAIL } from '@/lib/tv/contact'
import { sendMemberFlagEmail, sendWaitlistFallbackEmail } from '@/lib/tv/emails'
import { clampScreens, DEFAULT_TV_BILLING, isBilling, isTier, TIER_LABEL, TV_MEMBER_SWITCH_DAYS, TV_METADATA_TYPE, tvQuote, type TvAudience, type TvBilling } from '@/lib/tv/plans'
import { upsertWaitlist } from '@/lib/tv/waitlist-store'
import { memberByEmail, tvViewer } from '@/lib/tv/member'
import { rateLimit } from '@/lib/rate-limit'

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

export type TvCheckoutResult = { url: string } | { error: string; needsMemberSignIn?: boolean }

/**
 * Starts Stripe Checkout. Before January 1, 2027 this is a prepay reservation: today the office pays the one-time
 * fee plus its first billing period, the subscription trials until the end of that prepaid period, and the plan term
 * starts January 1, 2027 (see src/lib/tv/prepay.ts). From January 1, 2027 it is a plain subscription.
 *
 * Member pricing is verified here on the server, never trusted from the page: the signed-in account must be an
 * active member, or the email typed next to the member toggle must match an active member (checkout is then locked
 * to that email). A visitor who picks Member but cannot be verified gets an error and no checkout.
 */
export async function startTvCheckout(input: { tier: string; screens: number; email?: string; billing?: string; audience?: string }): Promise<TvCheckoutResult> {
  if (!checkoutIsOpen()) return { error: checkoutClosedMessage() }
  if (!isTier(input.tier)) return { error: 'Pick a plan first.' }
  const billing: TvBilling = isBilling(input.billing) ? input.billing : DEFAULT_TV_BILLING
  if (await limited(checkoutLimit)) return { error: 'Too many tries. Wait a minute and try again.' }
  const screens = clampScreens(input.screens)
  const viewer = await tvViewer()
  const wantsMember = input.audience === 'member'
  let audience: TvAudience = viewer.audience
  let email = viewer.email
  let userId = viewer.userId
  let doctorId = viewer.doctorId
  if (audience !== 'member' && wantsMember) {
    const typed = cleanEmail(input.email)
    const match = typed ? await memberByEmail(typed) : null
    if (!typed || !match) return { error: TV_MEMBER_UNVERIFIED_MESSAGE, needsMemberSignIn: true }
    audience = 'member'
    email = typed
    userId = match.userId
    doctorId = match.doctorId
  }
  // The first 50 offices, members and non-members together, get the founding price for their audience while spots
  // remain (re-counted from Stripe right now, never from a cached page). A paid reservation counts toward the 50.
  const founding = (await freshFoundingState()).open
  const quote = tvQuote({ tier: input.tier, audience, screens, founding, billing })
  const prepay = isPrepayPeriod()
  const meta: Record<string, string> = {
    type: TV_METADATA_TYPE,
    tier: quote.tier,
    billing: quote.billing,
    audience,
    screens: String(quote.screens),
    // NeuroChiro TV has no 6-month membership commitment.
    commitment_months: '0',
    ...(founding ? { founding: '1' } : {}),
    ...(prepay ? { prepay: '1', plan_starts: TV_PLAN_STARTS_AT.slice(0, 10), prepaid_until: TV_PREPAID_ENDS_AT[quote.billing].slice(0, 10) } : {}),
    // A non-member who joins NeuroChiro by this date moves to the member price (the member founding price if they hold a founding spot).
    ...(audience === 'nonmember' ? { member_switch_until: new Date(Math.max(Date.now(), Date.parse(TV_PLAN_STARTS_AT)) + TV_MEMBER_SWITCH_DAYS * 86_400_000).toISOString().slice(0, 10) } : {}),
  }
  const base = await siteBase()
  try {
    const lineItems = prepay ? await prepayCheckoutLineItems(quote) : await checkoutLineItems(quote)
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: lineItems,
      // A founding checkout holds its spot for 31 minutes (Stripe's minimum is 30), then the spot is released.
      ...(founding ? { expires_at: Math.floor(Date.now() / 1000) + 31 * 60 } : {}),
      // Always a fresh Stripe customer, so NeuroChiro TV never touches a membership subscription or billing page.
      ...(email ? { customer_email: email } : {}),
      billing_address_collection: 'auto',
      shipping_address_collection: { allowed_countries: ['US'] },
      phone_number_collection: { enabled: true },
      payment_method_collection: 'always',
      subscription_data: {
        metadata: meta,
        description: `NeuroChiro TV ${TIER_LABEL[quote.tier]}${founding ? ' (founding price)' : ''}, ${quote.screens} TV${quote.screens === 1 ? '' : 's'}${prepay ? `. Plan starts ${TV_PLAN_START_LABEL}. Prepaid through ${TV_PREPAID_ENDS_LABEL[quote.billing]}.` : ''}`,
        // Prepay: the recurring price first bills when the prepaid period ends (Jan 1, 2028 annual, Feb 1, 2027 monthly).
        ...(prepay ? { trial_end: prepaidTrialEnd(quote.billing), trial_settings: { end_behavior: { missing_payment_method: 'cancel' as const } } } : {}),
      },
      metadata: { ...meta, ...(userId ? { userId } : {}), ...(doctorId ? { doctorId } : {}), ...(viewer.practiceName ? { practiceName: viewer.practiceName.slice(0, 200) } : {}), ...(viewer.name ? { contactName: viewer.name.slice(0, 200) } : {}) },
      custom_text: {
        shipping_address: { message: prepay ? `Your NeuroChiro TV player box ships here in late December so it is ready by ${TV_PLAN_START_LABEL}. Use your office address.` : 'Your NeuroChiro TV player box ships here. Use your office address.' },
        submit: { message: prepay ? prepayCheckoutMessage(quote.billing, quote.recurringDollars) : `Your first payment is the first ${quote.billing === 'annual' ? 'year' : 'month'} plus the one-time fee shown above. After payment you will get a short setup form for your practice details.` },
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

/** Optional "get updates" list (secondary, never required before checkout). Dedupes by email. Falls back to an email to Dr. Ray if the table is missing. */
export async function joinTvWaitlist(input: { email: string; name?: string; practice?: string; tierInterest?: string }): Promise<{ ok: true; already: boolean } | { error: string }> {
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
