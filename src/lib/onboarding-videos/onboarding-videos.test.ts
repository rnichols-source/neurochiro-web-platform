import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { CLAIM_STALE_MS, ONBOARDING_VIDEO_PARTS, REQUIRED_PARTS, isValidPart, normalizeVideoBase, videoUrlFor } from './config.ts'
import { allRequiredDone, bothBooked, interviewBooked, reachedWatchedPoint, sendDecision } from './logic.ts'
import { interviewLinksBody, interviewLinksSubject } from './email.ts'
import { ONBOARDING_CONFIG } from '../onboarding-config.ts'
import { nextBookingNudge, type SetupStep } from '../go-live/plan.ts'

const ALL = [1, 2, 3, 4, 5, 6, 7, 8]
const NOW = Date.parse('2026-12-03T18:00:00Z')

describe('video config', () => {
  it('lists eight parts and requires all of them', () => {
    assert.equal(ONBOARDING_VIDEO_PARTS.length, 8)
    assert.deepEqual(REQUIRED_PARTS, ALL)
  })
  it('builds a url only from a clean https base', () => {
    assert.equal(normalizeVideoBase('https://cdn.example.com/onboarding/'), 'https://cdn.example.com/onboarding')
    assert.equal(normalizeVideoBase('http://insecure.example.com'), null)
    assert.equal(normalizeVideoBase(''), null)
    assert.equal(normalizeVideoBase(undefined), null)
    assert.equal(videoUrlFor(3, 'https://cdn.example.com/onboarding'), 'https://cdn.example.com/onboarding/part3.mp4')
    assert.equal(videoUrlFor(3, null), null)
    assert.equal(videoUrlFor(9, 'https://cdn.example.com'), null)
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
})
