#!/usr/bin/env node
/**
 * NeuroChiro TV: create the Dec 8, 2026 prices on the EXISTING NeuroChiro TV Stripe products. Additive only.
 * It never archives, edits or deletes a price, so subscriptions on older prices are untouched. Safe to re-run:
 * a price whose lookup key already exists is skipped. Dry run unless you pass --apply.
 *
 *   STRIPE_SECRET_KEY=sk_live_... node scripts/tv-create-stripe-prices.mjs          # shows what it would create
 *   STRIPE_SECRET_KEY=sk_live_... node scripts/tv-create-stripe-prices.mjs --apply
 *
 * Checkout finds each new price by its lookup key (src/lib/tv/plans.ts, TV_LOOKUP_KEYS), so nothing needs to be
 * pasted into the code after this runs. Product names are not changed here (see the PR notes).
 */
import Stripe from 'stripe'

const apply = process.argv.includes('--apply')
const key = process.env.STRIPE_SECRET_KEY
if (!key) { console.error('Set STRIPE_SECRET_KEY.'); process.exit(1) }
const stripe = new Stripe(key)

// product ids are the existing NeuroChiro TV products
const P = {
  basicMember: 'prod_Vjk3vWUE8k0x8k', // NeuroChiro TV Branded (Member)
  customMember: 'prod_Vjk3XxgTrOUZGX', // NeuroChiro TV Custom (Member)
  basicNon: 'prod_Vjk3JLjD1M8zGa', // NeuroChiro TV Branded (Non-Member)
  customNon: 'prod_Vjk3S7rO9jmcMG', // NeuroChiro TV Custom (Non-Member)
  setupMember: 'prod_Vjk3bIKSmfbosw', // NeuroChiro TV Custom Setup (Member)
  setupNon: 'prod_Vjk30qz3VXLnFB', // NeuroChiro TV Custom Setup (Non-Member)
  box: 'prod_Vjk3Rk9ba40Y0h', // NeuroChiro TV Player Box
}
const monthly = { interval: 'month' }
const annual = { interval: 'year' }
const PRICES = [
  // Founding member (first 50 offices; the founding price is not limited to NeuroChiro founding members)
  { lookup: 'nctv_basic_member_founding_monthly', product: P.basicMember, cents: 2900, recurring: monthly, nick: 'NeuroChiro TV Basic, Founding Member, monthly', founding: true },
  { lookup: 'nctv_custom_member_founding_monthly', product: P.customMember, cents: 9900, recurring: monthly, nick: 'NeuroChiro TV Custom, Founding Member, monthly', founding: true },
  { lookup: 'nctv_basic_member_founding_annual', product: P.basicMember, cents: 29000, recurring: annual, nick: 'NeuroChiro TV Basic, Founding Member, annual', founding: true },
  { lookup: 'nctv_custom_member_founding_annual', product: P.customMember, cents: 99000, recurring: annual, nick: 'NeuroChiro TV Custom, Founding Member, annual', founding: true },
  // Founding non-member (first 50 offices, created Dec 8, 2026 after Dr. Ray clarified founding is not member-only)
  // Created: basic monthly price_1UkZkBQ4WJOENoxrEUbUwJC2, custom monthly price_1UkZkGQ4WJOENoxrNaByJn2U,
  //          basic annual price_1UkZkHQ4WJOENoxrkHMLx9ni, custom annual price_1UkZkJQ4WJOENoxrZliYTjNZ
  { lookup: 'nctv_basic_nonmember_founding_monthly', product: P.basicNon, cents: 4900, recurring: monthly, nick: 'NeuroChiro TV Basic, Founding Non-Member, monthly', founding: true },
  { lookup: 'nctv_custom_nonmember_founding_monthly', product: P.customNon, cents: 14900, recurring: monthly, nick: 'NeuroChiro TV Custom, Founding Non-Member, monthly', founding: true },
  { lookup: 'nctv_basic_nonmember_founding_annual', product: P.basicNon, cents: 49000, recurring: annual, nick: 'NeuroChiro TV Basic, Founding Non-Member, annual', founding: true },
  { lookup: 'nctv_custom_nonmember_founding_annual', product: P.customNon, cents: 149000, recurring: annual, nick: 'NeuroChiro TV Custom, Founding Non-Member, annual', founding: true },
  // Regular member (replaces the older $49, $99, $490 and $990 member prices, which are left untouched)
  { lookup: 'nctv_basic_member_monthly_v2', product: P.basicMember, cents: 3900, recurring: monthly, nick: 'NeuroChiro TV Basic, Member, monthly' },
  { lookup: 'nctv_custom_member_monthly_v2', product: P.customMember, cents: 12900, recurring: monthly, nick: 'NeuroChiro TV Custom, Member, monthly' },
  { lookup: 'nctv_basic_member_annual_v2', product: P.basicMember, cents: 39000, recurring: annual, nick: 'NeuroChiro TV Basic, Member, annual' },
  { lookup: 'nctv_custom_member_annual_v2', product: P.customMember, cents: 129000, recurring: annual, nick: 'NeuroChiro TV Custom, Member, annual' },
  // Non-member
  { lookup: 'nctv_basic_nonmember_monthly_v2', product: P.basicNon, cents: 6900, recurring: monthly, nick: 'NeuroChiro TV Basic, Non-Member, monthly' },
  { lookup: 'nctv_custom_nonmember_monthly_v2', product: P.customNon, cents: 19900, recurring: monthly, nick: 'NeuroChiro TV Custom, Non-Member, monthly' },
  { lookup: 'nctv_basic_nonmember_annual_v2', product: P.basicNon, cents: 69000, recurring: annual, nick: 'NeuroChiro TV Basic, Non-Member, annual' },
  { lookup: 'nctv_custom_nonmember_annual_v2', product: P.customNon, cents: 199000, recurring: annual, nick: 'NeuroChiro TV Custom, Non-Member, annual' },
  // Dec 8, 2026 one-time fees. Left active for older checkouts. Checkout now uses the Dec 30 v2 prices below.
  { lookup: 'nctv_basic_setup_member', product: P.box, cents: 9900, nick: 'NeuroChiro TV Basic setup, Member (one time)' },
  { lookup: 'nctv_basic_setup_nonmember', product: P.box, cents: 19900, nick: 'NeuroChiro TV Basic setup, Non-Member (one time)' },
  { lookup: 'nctv_custom_build_member', product: P.setupMember, cents: 24900, nick: 'NeuroChiro TV Custom build, Member (one time)' },
  { lookup: 'nctv_custom_build_nonmember', product: P.setupNon, cents: 39900, nick: 'NeuroChiro TV Custom build, Non-Member (one time)' },
  // Dec 30, 2026 one-time fees. Already created in Stripe. Listed so a dry run reports them. Never create a second price.
  { lookup: 'nctv_basic_setup_member_v2', product: P.box, cents: 24900, nick: 'NeuroChiro TV Basic setup, Member (one time, Dec 30)' },
  { lookup: 'nctv_basic_setup_nonmember_v2', product: P.box, cents: 29900, nick: 'NeuroChiro TV Basic setup, Non-Member (one time, Dec 30)' },
  { lookup: 'nctv_custom_build_member_v2', product: P.setupMember, cents: 34900, nick: 'NeuroChiro TV Custom build, Member (one time, Dec 30)' },
  { lookup: 'nctv_custom_build_nonmember_v2', product: P.setupNon, cents: 49900, nick: 'NeuroChiro TV Custom build, Non-Member (one time, Dec 30)' },
  { lookup: 'nctv_extra_screen_setup', product: 'prod_Vjk3ManUlQz7Vt', cents: 19900, nick: 'NeuroChiro TV Extra TV setup (one time)' },
  // Already exist at these amounts (unchanged); listed so a dry run reports them. Never create a second price.
  { lookup: 'nctv_extra_screen_monthly', product: 'prod_Vjk3ManUlQz7Vt', cents: 1900, recurring: monthly, nick: 'NeuroChiro TV Extra Screen, monthly' },
  { lookup: 'nctv_extra_screen_annual', product: 'prod_Vjk3ManUlQz7Vt', cents: 19000, recurring: annual, nick: 'NeuroChiro TV Extra Screen, annual' },
]

for (const p of PRICES) {
  const found = await stripe.prices.list({ lookup_keys: [p.lookup], limit: 1 })
  if (found.data[0]) { console.log('exists ', p.lookup, found.data[0].id, found.data[0].unit_amount); continue }
  if (!apply) { console.log('would create', p.lookup, p.cents, p.product); continue }
  const created = await stripe.prices.create({
    currency: 'usd', unit_amount: p.cents, product: p.product, lookup_key: p.lookup, nickname: p.nick,
    ...(p.recurring ? { recurring: p.recurring } : {}),
    metadata: { type: 'neurochiro_tv', ...(p.founding ? { founding: '1' } : {}) },
  })
  console.log('created', p.lookup, created.id, created.unit_amount)
}
