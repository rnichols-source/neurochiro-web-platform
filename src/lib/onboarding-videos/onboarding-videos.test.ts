import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { CLAIM_STALE_MS, ONBOARDING_VIDEO_PARTS, ONBOARDING_VIDEOS_URL, REQUIRED_PARTS, isValidPart, vimeoEmbedUrlFor } from './config.ts'
import { allRequiredDone, bothBooked, interviewBooked, pickConsentedMobile, reachedWatchedPoint, sendDecision, textDecision, vimeoMethodReply, vimeoProgressFromMessage } from './logic.ts'
import { interviewLinksBody, interviewLinksSms, interviewLinksSubject } from './email.ts'
import { ONBOARDING_CONFIG } from '../onboarding-config.ts'
import { nextBookingNudge, type SetupStep } from '../go-live/plan.ts'

const ALL = [1, 2, 3, 4, 5, 6, 7, 8]
const NOW = Date.parse('2026-12-03T18:00:00Z')

describe('video config', () => {
  it('lists eight parts and requires all of them', () => {
    assert.equal(ONBOARDING_VIDEO_PARTS.length, 8)
    assert.deepEqual(REQUIRED_PARTS, ALL)
    assert.equal(ONBOARDING_VIDEOS_URL, 'https://neurochiro.co/doctor/welcome-videos')
  })
  it('builds an unlisted Vimeo embed url for each part', () => {
    assert.equal(vimeoEmbedUrlFor(1), 'https://player.vimeo.com/video/1252499495?h=414aca2e23')
    assert.equal(vimeoEmbedUrlFor(8), 'https://player.vimeo.com/video/1252499514?h=3a0ac7d08f')
    assert.equal(vimeoEmbedUrlFor(9), null)
    for (const item of ONBOARDING_VIDEO_PARTS) {
      const url = vimeoEmbedUrlFor(item.part)
      assert.equal(url, `https://player.vimeo.com/video/${item.vimeoId}?h=${item.vimeoHash}`)
      assert.match(item.vimeoId, /^[0-9]+$/)
      assert.match(item.vimeoHash, /^[a-f0-9]+$/)
    }
  })
  it('accepts only parts 1 to 8', () => {
    assert.equal(isValidPart(1), true)
    assert.equal(isValidPart(8), true)
    assert.equal(isValidPart(0), false)
    assert.equal(isValidPart(9), false)
    assert.equal(isValidPart(2.5), false)
    assert.equal(isValidPart('3'), false)
  })
})

describe('watched point', () => {
  it('counts only near the end of a real video', () => {
    assert.equal(reachedWatchedPoint(82, 90), true)
    assert.equal(reachedWatchedPoint(80, 90), false)
    assert.equal(reachedWatchedPoint(40, 90), false)
    assert.equal(reachedWatchedPoint(0, 0), false)
    assert.equal(reachedWatchedPoint(3, 3), false)
    assert.equal(reachedWatchedPoint(10, Number.NaN), false)
    assert.equal(reachedWatchedPoint(10, Number.POSITIVE_INFINITY), false)
  })
})

describe('vimeo postMessage progress', () => {
  it('reads timeupdate and ended events from the iframe payload', () => {
    assert.deepEqual(
      vimeoProgressFromMessage({ event: 'timeupdate', data: { seconds: 87, duration: 91, percent: 0.956 } }),
      { event: 'timeupdate', seconds: 87, duration: 91 },
    )
    assert.deepEqual(vimeoProgressFromMessage(JSON.stringify({ event: 'ended' })), { event: 'ended' })
    assert.equal(vimeoProgressFromMessage({ method: 'getDuration', value: 91 }), null)
    assert.equal(vimeoProgressFromMessage('not-json'), null)
    assert.deepEqual(vimeoMethodReply({ method: 'getCurrentTime', value: 87.004 }), { method: 'getCurrentTime', value: 87.004 })
    assert.deepEqual(vimeoMethodReply(JSON.stringify({ method: 'getDuration', value: 91 })), { method: 'getDuration', value: 91 })
    assert.equal(vimeoMethodReply({ method: 'play' }), null)
  })
})

describe('send decision', () => {
  it('waits until every required part is done', () => {
    assert.equal(allRequiredDone([1, 2, 3, 4, 5, 6, 7]), false)
    assert.deepEqual(sendDecision({ completed: [1, 2, 3, 4, 5, 6, 7], row: null, now: NOW }), { action: 'wait' })
    assert.equal(allRequiredDone(ALL), true)
  })
  it('claims and sends when all parts are done and nothing was sent', () => {
    assert.deepEqual(sendDecision({ completed: ALL, row: null, now: NOW }), { action: 'claim' })
  })
  it('never sends twice', () => {
    const sent = { sent_at: '2026-12-03T17:00:00Z', claimed_at: null, skipped_reason: null }
    assert.deepEqual(sendDecision({ completed: ALL, row: sent, now: NOW }), { action: 'done' })
    const skipped = { sent_at: null, claimed_at: null, skipped_reason: 'already_booked' }
    assert.deepEqual(sendDecision({ completed: ALL, row: skipped, now: NOW }), { action: 'done' })
  })
  it('leaves a fresh claim alone and takes over a stale or released one', () => {
    const fresh = { sent_at: null, claimed_at: new Date(NOW - 60_000).toISOString(), skipped_reason: null }
    assert.deepEqual(sendDecision({ completed: ALL, row: fresh, now: NOW }), { action: 'in_progress' })
    const staleAt = new Date(NOW - CLAIM_STALE_MS - 1000).toISOString()
    const stale = { sent_at: null, claimed_at: staleAt, skipped_reason: null }
    assert.deepEqual(sendDecision({ completed: ALL, row: stale, now: NOW }), { action: 'reclaim', claimedAt: staleAt })
    const released = { sent_at: null, claimed_at: null, skipped_reason: null }
    assert.deepEqual(sendDecision({ completed: ALL, row: released, now: NOW }), { action: 'reclaim', claimedAt: null })
  })
})

describe('booked interviews', () => {
  it('reads statuses the same way the setup nudges do', () => {
    assert.equal(interviewBooked(null), false)
    assert.equal(interviewBooked('not_booked'), false)
    assert.equal(interviewBooked('not_scheduled'), false)
    assert.equal(interviewBooked('scheduled'), true)
    assert.equal(bothBooked('scheduled', 'scheduled'), true)
    assert.equal(bothBooked('scheduled', null), false)
  })
})

describe('interview links email', () => {
  const body = interviewLinksBody({ firstName: 'Dr. Jane', spotlightUrl: ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT, igLiveUrl: ONBOARDING_CONFIG.CALENDLY_IG_LIVE })
  const text = `${interviewLinksSubject('Jane')} ${body}`
  it('has both labeled booking links from the same config the post-call email uses', () => {
    assert.ok(body.includes(`href="${ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT}"`))
    assert.ok(body.includes(`href="${ONBOARDING_CONFIG.CALENDLY_IG_LIVE}"`))
    assert.ok(body.includes('Book Your Spotlight Interview'))
    assert.ok(body.includes('Book Your IG Live Slot'))
  })
  it('follows the copy rules', () => {
    assert.ok(!/[\u2013\u2014]/.test(text), 'no em or en dashes')
    assert.ok(!/community member/i.test(text))
    assert.ok(body.includes('patients'))
    assert.ok(!/neurochirodirectory\.com/i.test(body), 'no old domain in the body')
    assert.ok(!/Dr\. Ray\s*<\/p>\s*$/.test(body.trim()), 'no sign-off')
    assert.ok(!/\b(cure|cures|cured)\b/i.test(text))
  })
  it('only links to the two booking pages', () => {
    const hrefs = [...body.matchAll(/href="([^"]+)"/g)].map((match) => match[1])
    assert.deepEqual(hrefs.sort(), [ONBOARDING_CONFIG.CALENDLY_IG_LIVE, ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT].sort())
  })
  it('greets by name, once, and falls back when there is no name', () => {
    assert.equal(interviewLinksSubject('Jane'), 'Your two interview links, Dr. Jane')
    assert.equal(interviewLinksSubject('Dr. Jane'), 'Your two interview links, Dr. Jane')
    assert.equal(interviewLinksSubject(''), 'Your two interview links, Dr. Doctor')
  })
})

describe('booking nudges after the videos email', () => {
  const notBooked: Record<SetupStep, boolean> = {
    activate_login: true,
    finish_profile: true,
    book_spotlight: false,
    book_ig_live: false,
    add_text_number: true,
  }
  const base = { daysSinceLive: 7, onboardingCallCompleted: true, done: notBooked, sentKeys: [] as string[] }
  it('still nudges when the videos email was not sent', () => {
    assert.equal(nextBookingNudge(base)?.step, 'book_spotlight')
    assert.equal(nextBookingNudge({ ...base, interviewLinksEmailed: false })?.step, 'book_spotlight')
  })
  it('skips both booking nudges once the videos email was sent', () => {
    assert.equal(nextBookingNudge({ ...base, interviewLinksEmailed: true }), null)
    assert.equal(nextBookingNudge({ ...base, daysSinceLive: 14, interviewLinksEmailed: true }), null)
  })
  it('nudges a video-route member after day 4 even if the onboarding call was never marked complete', () => {
    const videoOnly = { ...base, onboardingCallCompleted: false, onboardingVideosCompleted: true }
    assert.equal(nextBookingNudge(videoOnly)?.step, 'book_spotlight')
    assert.equal(nextBookingNudge({ ...videoOnly, daysSinceLive: 4 }), null)
    assert.equal(nextBookingNudge({ ...base, onboardingCallCompleted: false, onboardingVideosCompleted: false }), null)
    assert.equal(nextBookingNudge({ ...videoOnly, interviewLinksEmailed: true }), null)
  })
})

describe('consented text-alert mobile', () => {
  const consent = '2026-12-03T17:00:00Z'
  it('uses the first valid lead-alert mobile only when alerts are on and consented', () => {
    assert.equal(pickConsentedMobile({
      leadAlertPhones: ['+15551212', '864-555-0199', '+16045550199'],
      smsAlertsEnabled: true,
      smsAlertsConsentAt: consent,
    }), '+18645550199')
  })
  it('returns null without consent, without alerts, or with no usable alert mobile', () => {
    const phones = ['+18645550199']
    assert.equal(pickConsentedMobile({ leadAlertPhones: phones, smsAlertsEnabled: true, smsAlertsConsentAt: null }), null)
    assert.equal(pickConsentedMobile({ leadAlertPhones: phones, smsAlertsEnabled: false, smsAlertsConsentAt: consent }), null)
    assert.equal(pickConsentedMobile({ leadAlertPhones: [], smsAlertsEnabled: true, smsAlertsConsentAt: consent }), null)
    assert.equal(pickConsentedMobile({ leadAlertPhones: null, smsAlertsEnabled: true, smsAlertsConsentAt: consent }), null)
  })
  it('ignores a public office number if someone passes it as a lone non-alert value outside the list', () => {
    // The helper never has an office-phone argument. An unusable string in the alert list is skipped.
    assert.equal(pickConsentedMobile({
      leadAlertPhones: ['not-a-number', '+18645550199'],
      smsAlertsEnabled: true,
      smsAlertsConsentAt: consent,
    }), '+18645550199')
  })
})

describe('text send decision is independent of the email', () => {
  it('still claims a text after the email already went out', () => {
    const emailDone = { sent_at: '2026-12-03T17:00:00Z', claimed_at: null, skipped_reason: null }
    const noText = { sms_sent_at: null, sms_claimed_at: null, sms_skipped_reason: null }
    assert.deepEqual(sendDecision({ completed: ALL, row: emailDone, now: NOW }), { action: 'done' })
    assert.deepEqual(textDecision({ completed: ALL, row: noText, now: NOW }), { action: 'reclaim', claimedAt: null })
  })
  it('still claims an email after the text already went out', () => {
    const noEmail = { sent_at: null, claimed_at: null, skipped_reason: null }
    const textDone = { sms_sent_at: '2026-12-03T17:00:00Z', sms_claimed_at: null, sms_skipped_reason: null }
    assert.deepEqual(textDecision({ completed: ALL, row: textDone, now: NOW }), { action: 'done' })
    assert.deepEqual(sendDecision({ completed: ALL, row: noEmail, now: NOW }), { action: 'reclaim', claimedAt: null })
  })
  it('does not retry a skipped or sent text', () => {
    const skipped = { sms_sent_at: null, sms_claimed_at: null, sms_skipped_reason: 'no_consented_mobile' }
    assert.deepEqual(textDecision({ completed: ALL, row: skipped, now: NOW }), { action: 'done' })
    const sent = { sms_sent_at: '2026-12-03T17:00:00Z', sms_claimed_at: null, sms_skipped_reason: null }
    assert.deepEqual(textDecision({ completed: ALL, row: sent, now: NOW }), { action: 'done' })
  })
})

describe('interview links text', () => {
  const sms = interviewLinksSms({ firstName: 'Jane', spotlightUrl: ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT, igLiveUrl: ONBOARDING_CONFIG.CALENDLY_IG_LIVE })
  it('stays short, includes both labeled links, and has the STOP line', () => {
    assert.ok(sms.length <= 300, `too long: ${sms.length}`)
    assert.ok(sms.includes(`Spotlight ${ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT}`))
    assert.ok(sms.includes(`IG Live ${ONBOARDING_CONFIG.CALENDLY_IG_LIVE}`))
    assert.ok(sms.endsWith('Reply STOP to opt out.'))
    assert.ok(!/[–—]/.test(sms))
    assert.ok(!/community member/i.test(sms))
    assert.equal(sms, 'Dr. Jane, you finished your NeuroChiro onboarding videos. Book your two interviews: Spotlight ' + ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT + ' IG Live ' + ONBOARDING_CONFIG.CALENDLY_IG_LIVE + ' Reply STOP to opt out.')
  })
  it('still fits with a longer first name', () => {
    const long = interviewLinksSms({ firstName: 'Christopher', spotlightUrl: ONBOARDING_CONFIG.CALENDLY_SPOTLIGHT, igLiveUrl: ONBOARDING_CONFIG.CALENDLY_IG_LIVE })
    assert.ok(long.length <= 300, `too long: ${long.length}`)
  })
})
