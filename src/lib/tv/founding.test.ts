import { test } from 'node:test'
import assert from 'node:assert/strict'
import { foundingCounterCopy, foundingState, TV_FOUNDING_CAP, TV_FOUNDING_CLOSES_AT, TV_FOUNDING_RULES, TV_SWITCH_COPY } from './founding.ts'

const dec = new Date('2026-12-05T12:00:00Z')

test('founding is open below 50 and counts spots left', () => {
  const s = foundingState(12, dec)
  assert.equal(s.open, true)
  assert.equal(s.spotsLeft, 38)
  assert.equal(foundingCounterCopy(s), '38 of 50 founding spots left')
})

test('at 50 it switches to regular member prices', () => {
  const s = foundingState(TV_FOUNDING_CAP, dec)
  assert.equal(s.open, false)
  assert.equal(s.reason, 'full')
  assert.equal(foundingState(60, dec).spotsLeft, 0)
})

test('it ends at the end of January 31, 2027 Eastern', () => {
  assert.equal(TV_FOUNDING_CLOSES_AT, '2027-02-01T05:00:00.000Z')
  assert.equal(foundingState(3, new Date('2027-02-01T04:59:59Z')).open, true)
  assert.equal(foundingState(3, new Date('2027-02-01T05:00:00Z')).open, false)
  assert.equal(foundingState(3, new Date('2027-02-01T05:00:00Z')).reason, 'ended')
})

test('an unreadable count fails closed, so nobody is shown a price that checkout will not honor', () => {
  const s = foundingState(null, dec)
  assert.equal(s.open, false)
  assert.equal(s.reason, 'unknown')
})

test('founding copy has no dashes and names the dates and the 90 day switch', () => {
  for (const text of [TV_FOUNDING_RULES, TV_SWITCH_COPY]) assert.ok(!/[\u2013\u2014]/.test(text))
  assert.ok(TV_FOUNDING_RULES.includes('January 31, 2027'))
  assert.ok(TV_SWITCH_COPY.includes('90 days'))
  assert.equal(TV_FOUNDING_CAP, 50)
  assert.ok(TV_FOUNDING_RULES.includes('first 50 offices'))
})

test('founding wording is for the first 50 offices, not NeuroChiro founding members', () => {
  for (const text of [TV_FOUNDING_RULES, TV_SWITCH_COPY]) assert.ok(!/founding member/i.test(text))
  assert.ok(TV_FOUNDING_RULES.includes('whether or not they are NeuroChiro members'))
  assert.ok(TV_FOUNDING_RULES.includes('non-members'))
  assert.ok(TV_SWITCH_COPY.includes('member founding price'))
})
