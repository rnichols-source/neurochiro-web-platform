import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dollars, TV_PRICES } from './plans.ts'
import { TV_FOUNDING_CAP, TV_LAUNCH_LABEL } from './founding.ts'
import { TV_PLAN_START_LABEL } from './prepay.ts'
import {
  TV_PORTAL_BANNER_REAPPEAR_DAYS,
  TV_PORTAL_PROMO_CAMPAIGN,
  TV_PORTAL_PROMO_ENABLED,
  TV_PORTAL_PROMO_HREF,
  foundingOpenByDate,
  foundingOpenForPromo,
  isTvPortalPromoEnabled,
  memberMaySeeTvPromo,
  officeHasTv,
  showBanner,
  showModal,
  tvPromoCopy,
  tvPromoCopyText,
  tvPromoModalAllowed,
  withBannerDismissed,
  withModalSeen,
  type TvPromoRecord,
} from './portal-promo.ts'

const now = new Date('2026-12-14T15:00:00Z')
const day = 24 * 60 * 60 * 1000

function record(partial: Partial<TvPromoRecord> = {}): TvPromoRecord {
  return {
    campaign: TV_PORTAL_PROMO_CAMPAIGN,
    modalSeenAt: null,
    bannerDismissedAt: null,
    ...partial,
  }
}

test('officeHasTv counts active, past due and pending, and ignores canceled, incomplete and an empty list', () => {
  for (const status of ['active', 'past_due', 'pending']) {
    assert.equal(officeHasTv([{ status }]), true, status)
  }
  for (const status of ['canceled', 'incomplete']) {
    assert.equal(officeHasTv([{ status }]), false, status)
  }
  assert.equal(officeHasTv([]), false)
  assert.equal(officeHasTv([{ status: 'canceled' }, { status: 'pending' }]), true)
  assert.equal(officeHasTv([{ status: 'incomplete' }, { status: 'canceled' }]), false)
})

test('the banner hides for 7 days after dismiss and then returns', () => {
  assert.equal(TV_PORTAL_BANNER_REAPPEAR_DAYS, 7)
  assert.equal(showBanner(null, now), true)
  assert.equal(showBanner(record(), now), true)
  const hide = new Date(now.getTime() - (TV_PORTAL_BANNER_REAPPEAR_DAYS * day - 1)).toISOString()
  assert.equal(showBanner(record({ bannerDismissedAt: hide }), now), false)
  const back = new Date(now.getTime() - TV_PORTAL_BANNER_REAPPEAR_DAYS * day).toISOString()
  assert.equal(showBanner(record({ bannerDismissedAt: back }), now), true)
  const later = new Date(now.getTime() - (TV_PORTAL_BANNER_REAPPEAR_DAYS + 1) * day).toISOString()
  assert.equal(showBanner(record({ bannerDismissedAt: later }), now), true)
  assert.equal(showBanner(record({ campaign: 'older', bannerDismissedAt: hide }), now), true)
})

test('the pop-up shows once per campaign', () => {
  assert.equal(showModal(null), true)
  assert.equal(showModal(record()), true)
  assert.equal(showModal(record({ modalSeenAt: now.toISOString() })), false)
  assert.equal(showModal(record({ campaign: 'older', modalSeenAt: now.toISOString() })), true)
  const seen = withModalSeen(record({ bannerDismissedAt: now.toISOString() }), now)
  assert.equal(showModal(seen), false)
  assert.equal(seen.bannerDismissedAt, now.toISOString())
  const dismissed = withBannerDismissed(seen, now)
  assert.equal(dismissed.modalSeenAt, seen.modalSeenAt)
  assert.ok(dismissed.bannerDismissedAt)
})

test('the kill switch is on unless the flag or the env string says off', () => {
  assert.equal(TV_PORTAL_PROMO_ENABLED, true)
  assert.equal(isTvPortalPromoEnabled(undefined), true)
  assert.equal(isTvPortalPromoEnabled(''), true)
  assert.equal(isTvPortalPromoEnabled('on'), true)
  assert.equal(isTvPortalPromoEnabled('off'), false)
  assert.equal(TV_PORTAL_PROMO_HREF, '/tv#pricing')
})

test('only an approved paid member without TV sees the promo', () => {
  const yes = { enabled: true, hasDoctor: true, approved: true, applicationGate: null, tier: 'pro', status: 'active', hasTv: false as boolean | null }
  assert.equal(memberMaySeeTvPromo(yes), true)
  assert.equal(memberMaySeeTvPromo({ ...yes, tier: 'neuros', status: 'trialing' }), true)
  assert.equal(memberMaySeeTvPromo({ ...yes, status: 'past_due' }), true)
  assert.equal(memberMaySeeTvPromo({ ...yes, enabled: false }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, hasDoctor: false }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, approved: false }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, applicationGate: 'review' }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, status: 'canceled' }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, tier: 'free', status: 'active' }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, tier: 'growth', status: 'active' }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, hasTv: true }), false)
  assert.equal(memberMaySeeTvPromo({ ...yes, hasTv: null }), false)
})

test('the pop-up skips onboarding videos and any gate', () => {
  assert.equal(tvPromoModalAllowed('/doctor/dashboard', false), true)
  assert.equal(tvPromoModalAllowed('/doctor/profile', false), true)
  assert.equal(tvPromoModalAllowed('/doctor/welcome-videos', false), false)
  assert.equal(tvPromoModalAllowed('/doctor/welcome-videos/', false), false)
  assert.equal(tvPromoModalAllowed('/doctor/dashboard?x=1', false), true)
  assert.equal(tvPromoModalAllowed('/doctor/dashboard', true), false)
})

test('an unknown founding count uses the close date and does not invent spots left', () => {
  assert.equal(foundingOpenForPromo({ open: true, reason: 'open' }, now), true)
  assert.equal(foundingOpenForPromo({ open: false, reason: 'full' }, now), false)
  assert.equal(foundingOpenForPromo({ open: false, reason: 'ended' }, now), false)
  assert.equal(foundingOpenForPromo({ open: false, reason: 'unknown' }, now), foundingOpenByDate(now))
  assert.equal(foundingOpenByDate(now), true)
  assert.equal(foundingOpenByDate(new Date('2027-02-01T05:00:00Z')), false)
})

test('promo copy uses TV prices and dates, with no dashes, no cure, and neurochiro.co', () => {
  const open = tvPromoCopy(true, now)
  const text = tvPromoCopyText(open)
  assert.equal(open.banner, `NeuroChiro TV starts ${TV_LAUNCH_LABEL}. Founding price for the first ${TV_FOUNDING_CAP} offices, from ${dollars(TV_PRICES.monthly.founding.branded)}/mo.`)
  assert.ok(open.priceLine.includes(`${TIER_PRICE('founding', 'branded')}/mo`))
  assert.ok(open.priceLine.includes(`${TIER_PRICE('founding', 'custom')}/mo`))
  assert.ok(open.priceLine.includes(dollars(TV_PRICES.annual.founding.branded)))
  assert.ok(open.priceLine.includes(dollars(TV_PRICES.annual.founding.custom)))
  assert.ok(open.priceLine.includes(dollars(TV_PRICES.oneTime.branded.member)))
  assert.ok(open.priceLine.includes(dollars(TV_PRICES.oneTime.custom.member)))
  assert.ok(open.priceLine.includes(`Each extra TV has an additional ${dollars(TV_PRICES.extraScreenSetup)} one-time setup fee`))
  assert.ok(open.priceLine.includes(`${TV_PRICES.annual.founding.branded / TV_PRICES.monthly.founding.branded} times`))
  assert.equal(open.launchLine, `Launches ${TV_PLAN_START_LABEL}. Reserve now and your plan starts then.`)
  assert.ok(text.includes('neurochiro.co'))
  assert.equal(/[\u2013\u2014]/.test(text), false)
  assert.equal(/cure/i.test(text), false)
  assert.equal(/alignlife/i.test(text), false)
  assert.equal(/\p{Extended_Pictographic}/u.test(text), false)

  const closed = tvPromoCopy(false, now)
  const closedText = tvPromoCopyText(closed)
  assert.equal(closed.banner, `NeuroChiro TV starts ${TV_LAUNCH_LABEL}. Member price from ${dollars(TV_PRICES.monthly.member.branded)}/mo.`)
  assert.equal(/first \d+ offices/.test(closedText), false)
  assert.ok(closed.priceLine.includes(dollars(TV_PRICES.monthly.member.branded)))
  assert.ok(closed.priceLine.includes(dollars(TV_PRICES.monthly.member.custom)))
  assert.ok(closed.priceLine.includes(dollars(TV_PRICES.annual.member.branded)))
  assert.ok(closed.priceLine.includes(dollars(TV_PRICES.annual.member.custom)))
  assert.equal(/[\u2013\u2014]/.test(closedText), false)

  const live = tvPromoCopy(true, new Date('2027-01-02T15:00:00Z'))
  assert.ok(live.banner.startsWith(`NeuroChiro TV launched ${TV_LAUNCH_LABEL}.`))
  assert.equal(live.launchLine, `Live since ${TV_PLAN_START_LABEL}.`)
})

function TIER_PRICE(rate: 'founding' | 'member', tier: 'branded' | 'custom'): string {
  return dollars(TV_PRICES.monthly[rate][tier])
}
