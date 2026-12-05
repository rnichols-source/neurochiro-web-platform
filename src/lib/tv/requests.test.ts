import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addBusinessDays, copyProblems, isIncluded, nextCycleStart, planRequest } from './requests.ts'

const d = (s: string) => new Date(`${s}T15:00:00Z`)

test('spotlight sent by the 20th goes live next 1st', () => {
  assert.equal(nextCycleStart(d('2026-12-20')).toISOString().slice(0, 10), '2027-01-01')
  assert.equal(nextCycleStart(d('2026-12-21')).toISOString().slice(0, 10), '2027-02-01')
})

test('business days skip weekends', () => {
  assert.equal(addBusinessDays(d('2026-12-04'), 5).toISOString().slice(0, 10), '2026-12-11')
})

test('promo needs an end date, max 60 days, 5 business days lead', () => {
  const base = { kind: 'promo', title: 'New Patient Week' }
  assert.equal(planRequest(base, d('2026-12-02')).ok, false)
  assert.equal(planRequest({ ...base, startDate: '2027-01-01', endDate: '2027-03-15' }, d('2026-12-02')).ok, false)
  const r = planRequest({ ...base, startDate: '2026-12-03', endDate: '2026-12-31' }, d('2026-12-02'))
  assert.ok(r.ok)
  if (r.ok) assert.equal(r.plan.goLiveDate, '2026-12-09')
  const late = planRequest({ ...base, startDate: '2026-12-03', endDate: '2026-12-05' }, d('2026-12-02'))
  assert.equal(late.ok, false)
})

test('copy rules catch cure claims and dashes', () => {
  assert.deepEqual(copyProblems('Join our gift drive'), [])
  assert.ok(copyProblems('We cure headaches').length > 0)
  assert.ok(copyProblems('Dec 1 \u2014 Dec 5').length > 0)
  assert.ok(copyProblems('Treatment special').length > 0)
  assert.equal(planRequest({ kind: 'spotlight', title: 'Heal your back' }, d('2026-12-02')).ok, false)
})

test('custom includes one request a month, branded none', () => {
  assert.equal(isIncluded('custom', 0), true)
  assert.equal(isIncluded('custom', 1), false)
  assert.equal(isIncluded('branded', 0), false)
})
