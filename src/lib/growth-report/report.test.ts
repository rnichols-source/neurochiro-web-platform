import assert from 'node:assert/strict'
import { test } from 'node:test'
import { funnelFor, monthClicks, monthViews } from './counts.ts'
import { growthReportBody, growthReportSubject } from './html.ts'
import { inHalfOpenRange, previousEasternMonth } from './month.ts'

test('January 1 Eastern reports December, including the last day', () => {
  const month = previousEasternMonth(new Date('2027-01-01T17:00:00.000Z'))
  assert.equal(month.label, 'December 2026')
  assert.equal(month.start.toISOString(), '2026-12-01T05:00:00.000Z')
  assert.equal(month.end.toISOString(), '2027-01-01T05:00:00.000Z')
  assert.equal(inHalfOpenRange('2026-12-31T23:30:00.000-05:00', month.start, month.end), true)
  assert.equal(inHalfOpenRange('2027-01-01T00:30:00.000-05:00', month.start, month.end), false)
})

test('the old last-day midnight cutoff is not used', () => {
  const month = previousEasternMonth(new Date('2026-12-01T13:00:00.000Z'))
  assert.equal(month.label, 'November 2026')
  assert.equal(inHalfOpenRange('2026-11-30T20:00:00.000Z', month.start, month.end), true)
})

test('patient requests count even when click actions are zero', () => {
  const rows = [
    { id: 'a', created_at: '2026-11-10T15:00:00.000Z', status: 'acknowledged', contact_outcome: 'patient_contacted_confirmed', outcome_detail: 'called' },
    { id: 'b', created_at: '2026-11-12T15:00:00.000Z', status: 'acknowledged', contact_outcome: 'patient_contacted_confirmed', outcome_detail: 'booked' },
  ]
  const pipeline = [
    { source_id: 'a', stage: 'contacted' },
    { source_id: 'b', stage: 'started_care' },
  ]
  const month = previousEasternMonth(new Date('2026-12-01T13:00:00.000Z'))
  const funnel = funnelFor(rows, pipeline, month)
  assert.deepEqual(funnel, { requests: 2, contacted: 2, booked: 1, startedCare: 1 })
})

test('spam and withdrawn requests are left out', () => {
  const funnel = funnelFor([
    { id: 's', created_at: '2026-11-10T15:00:00.000Z', status: 'spam' },
    { id: 'w', created_at: '2026-11-10T15:00:00.000Z', status: 'withdrawn' },
    { id: 'ok', created_at: '2026-11-10T15:00:00.000Z', status: 'new' },
  ], [], null)
  assert.equal(funnel.requests, 1)
})

test('monthly views come from profile_view events, not the lifetime counter', () => {
  const month = previousEasternMonth(new Date('2026-12-01T13:00:00.000Z'))
  const events = [
    { doctor_id: 'd1', event_type: 'profile_view', created_at: '2026-11-04T15:00:00.000Z' },
    { doctor_id: 'd1', event_type: 'profile_view', created_at: '2026-10-04T15:00:00.000Z' },
    { doctor_id: 'd1', event_type: 'phone_tap', created_at: '2026-11-05T15:00:00.000Z' },
  ]
  assert.equal(monthViews(events, 'd1', month), 1)
  assert.equal(monthClicks(events, 'd1', month).phone, 1)
})

test('report copy labels monthly and all-time numbers separately and has no em dash', () => {
  const html = growthReportBody({
    name: 'Ada',
    monthLabel: 'November 2026',
    monthViews: 12,
    allTimeViews: 400,
    monthFunnel: { requests: 2, contacted: 1, booked: 1, startedCare: 1 },
    allTimeFunnel: { requests: 9, contacted: 6, booked: 3, startedCare: 2 },
    clicks: { phone: 0, website: 0, booking: 0, contact: 0 },
    monthReported: 2,
    allTimeReported: 2,
    totalDoctors: 10,
    slug: 'ada',
  })
  assert.match(html, /November 2026 profile views/)
  assert.match(html, /All-time profile views/)
  assert.match(html, /Patient requests in November 2026/)
  assert.match(html, /Patient requests, all time/)
  assert.match(html, /Profile clicks in November 2026/)
  assert.match(html, /Patients you told us found you through NeuroChiro/)
  assert.match(html, /tell us on your dashboard/)
  assert.equal(html.includes('—'), false)
  assert.equal(growthReportSubject('November 2026').includes('—'), false)
})
