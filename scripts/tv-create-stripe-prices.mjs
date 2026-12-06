#!/usr/bin/env node
/**
 * NeuroChiro TV: create the Dec 5, 2026 prices on the EXISTING NeuroChiro TV Stripe products. Additive only.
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
  { lookup: 'nctv_basic_member_founding_monthly', product: P.basicMember, cents: 3300, recurring: monthly, nick: 'NeuroChiro TV Basic, Founding Member, monthly', founding: true },
  { lookup: 'nctv_custom_member_founding_monthly', product: P.customMember, cents: 7900, recurring: monthly, nick: 'NeuroChiro TV Custom, Founding Member, monthly', founding: true },
  { lookup: 'nctv_basic_nonmember_monthly_v2', product: P.basicNon, cents: 7900, recurring: monthly, nick: 'NeuroChiro TV Basic, Non-Member, monthly' },
  { lookup: 'nctv_custom_nonmember_monthly_v2', product: P.customNon, cents: 14900, recurring: monthly, nick: 'NeuroChiro TV Custom, Non-Member, monthly' },
  { lookup: 'nctv_basic_setup_member', product: P.box, cents: 9900, nick: 'NeuroChiro TV Basic setup, Member (one time)' },
  { lookup: 'nctv_basic_setup_nonmember', product: P.box, cents: 19900, nick: 'NeuroChiro TV Basic setup, Non-Member (one time)' },
  { lookup: 'nctv_custom_build_member', product: P.setupMember, cents: 24900, nick: 'NeuroChiro TV Custom build, Member (one time)' },
  { lookup: 'nctv_custom_build_nonmember', product: P.setupNon, cents: 39900, nick: 'NeuroChiro TV Custom build, Non-Member (one time)' },
  { lookup: 'nctv_basic_member_founding_annual', product: P.basicMember, cents: 33000, recurring: annual, nick: 'NeuroChiro TV Basic, Founding Member, annual', founding: true },
  { lookup: 'nctv_custom_member_founding_annual', product: P.customMember, cents: 79000, recurring: annual, nick: 'NeuroChiro TV Custom, Founding Member, annual', founding: true },
  { lookup: 'nctv_basic_nonmember_annual_v2', product: P.basicNon, cents: 79000, recurring: annual, nick: 'NeuroChiro TV Basic, Non-Member, annual' },
  { lookup: 'nctv_custom_nonmember_annual_v2', product: P.customNon, cents: 149000, recurring: annual, nick: 'NeuroChiro TV Custom, Non-Member, annual' },
  // Already exist at these amounts; listed so a dry run reports them. Never create a second price.
  { lookup: 'nctv_branded_member_annual', product: P.basicMember, cents: 49000, recurring: annual, nick: 'NeuroChiro TV Basic, Member, annual' },
  { lookup: 'nctv_custom_member_annual', product: P.customMember, cents: 99000, recurring: annual, nick: 'NeuroChiro TV Custom, Member, annual' },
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
