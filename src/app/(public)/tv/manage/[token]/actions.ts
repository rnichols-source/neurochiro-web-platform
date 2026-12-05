'use server'

import { headers } from 'next/headers'
import { stripe } from '@/lib/stripe'
import { rateLimit } from '@/lib/rate-limit'
import { tvByToken } from '@/lib/tv/store'

export type TvBillingResult = { url: string } | { error: string }

const limiter = rateLimit('tv-billing', { maxRequests: 6, windowMs: 60_000 })

async function siteBase(): Promise<string> {
  if (process.env.VERCEL_ENV === 'production') return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') || h.get('host')
  if (host) return `${host.startsWith('localhost') ? 'http' : 'https'}://${host}`
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

/**
 * Opens the Stripe customer portal for one NeuroChiro TV subscription. The private link token is the login, the
 * same as the intake and request pages. NeuroChiro TV always has its own Stripe customer, so the portal never
 * shows a membership. "cancel" opens straight on the cancel step for this subscription only.
 */
export async function openTvBilling(token: string, mode: 'manage' | 'cancel'): Promise<TvBillingResult> {
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (!limiter.check(ip).allowed) return { error: 'Too many tries. Wait a minute and try again.' }
  const row = await tvByToken(token)
  if (!row || !row.customerId) return { error: 'We could not find your subscription. Reply to any NeuroChiro TV email and we will help.' }
  const returnUrl = `${await siteBase()}/tv/manage/${token}`
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: row.customerId,
      return_url: returnUrl,
      ...(mode === 'cancel' && row.subscriptionId
        ? { flow_data: { type: 'subscription_cancel' as const, subscription_cancel: { subscription: row.subscriptionId }, after_completion: { type: 'redirect' as const, redirect: { return_url: returnUrl } } } }
        : {}),
    })
    return { url: session.url }
  } catch (error) {
    console.error('[neurochiro-tv] billing portal failed', error instanceof Error ? error.message : 'error')
    return { error: 'The billing page did not open. Reply to any NeuroChiro TV email and we will take care of it.' }
  }
}
