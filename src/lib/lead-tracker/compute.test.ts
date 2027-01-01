import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buildDoctorLeadRows,
  countNear,
  doctorsCsv,
  isRealPatientRequest,
  median,
  monthTrend,
  networkTotals,
  topUnmatchedAreas,
} from './compute.ts'

const now = new Date('2027-01-15T17:00:00.000Z')

const doctors = [
  { id: 'd1', name: 'Dr. Ada', city: 'Greer', state: 'SC', tier: 'pro', isTest: false, lat: 34.9, lng: -82.2 },
  { id: 'd2', name: 'Dr. Test', city: 'Austin', state: 'TX', tier: 'pro', isTest: true, lat: 30.2, lng: -97.7 },
]

test('spam, withdrawn, and test-doctor requests are left out', () => {
  const testIds = new Set(['d2'])
  assert.equal(isRealPatientRequest({ id: '1', doctor_id: 'd1', created_at: now.toISOString(), status: 'new' }, testIds), true)
  assert.equal(isRealPatientRequest({ id: '2', doctor_id: 'd1', created_at: now.toISOString(), status: 'spam' }, testIds), false)
  assert.equal(isRealPatientRequest({ id: '3', doctor_id: 'd1', created_at: now.toISOString(), status: 'withdrawn' }, testIds), false)
  assert.equal(isRealPatientRequest({ id: '4', doctor_id: 'd2', created_at: now.toISOString(), status: 'new' }, testIds), false)
})

test('doctor rows count month windows, delivery, outcomes, and median response', () => {
  const rows = buildDoctorLeadRows({
    doctors,
    requests: [
      { id: 'a', doctor_id: 'd1', created_at: '2027-01-10T15:00:00.000Z', status: 'acknowledged', acknowledged_at: '2027-01-10T17:00:00.000Z', contact_outcome: 'patient_contacted_confirmed', outcome_detail: 'called' },
      { id: 'b', doctor_id: 'd1', created_at: '2026-12-10T15:00:00.000Z', status: 'acknowledged', acknowledged_at: '2026-12-11T15:00:00.000Z', contact_outcome: 'patient_contacted_confirmed', outcome_detail: 'booked' },
      { id: 'c', doctor_id: 'd1', created_at: '2027-01-12T15:00:00.000Z', status: 'new', contact_outcome: 'will_call_today', outcome_detail: 'voicemail' },
      { id: 'spam', doctor_id: 'd1', created_at: '2027-01-12T15:00:00.000Z', status: 'spam' },
      { id: 'test', doctor_id: 'd2', created_at: '2027-01-12T15:00:00.000Z', status: 'new' },
    ],
    pipeline: [
      { source_id: 'a', stage: 'contacted' },
      { source_id: 'b', stage: 'started_care' },
      { source_id: 'c', stage: 'requested' },
    ],
    notifications: [{ contact_request_id: 'a', kind: 'doctor_initial', channel: 'email', status: 'sent' }],
    texts: [{ contact_request_id: 'b', kind: 'doctor_new_lead', status: 'sent' }],
    now,
  })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].thisMonth, 2)
  assert.equal(rows[0].lastMonth, 1)
  assert.equal(rows[0].allTime, 3)
  assert.equal(rows[0].delivered, 2)
  assert.equal(rows[0].contacted, 2)
  assert.equal(rows[0].booked, 1)
  assert.equal(rows[0].startedCare, 1)
  assert.equal(rows[0].openStalled, 1)
  assert.equal(rows[0].medianResponseHours, 13)
  const totals = networkTotals(rows)
  assert.equal(totals.allTime, 3)
  assert.equal(monthTrend([
    { id: 'a', doctor_id: 'd1', created_at: '2027-01-10T15:00:00.000Z', status: 'acknowledged', contact_outcome: 'patient_contacted_confirmed' },
  ], [{ source_id: 'a', stage: 'contacted' }], new Set()).at(-1)?.requests, 1)
})

test('median handles even and empty lists', () => {
  assert.equal(median([]), null)
  assert.equal(median([2, 10, 4]), 4)
  assert.equal(median([2, 4]), 3)
})

test('area counts stay inside the radius and last 90 days', () => {
  const points = [
    { id: '1', source: 'instagram_waitlist' as const, city: 'Greer', state: 'SC', zip: '29650', lat: 34.94, lng: -82.23, at: '2027-01-01T00:00:00.000Z', unmatched: true },
    { id: '2', source: 'demand_mention' as const, city: 'Austin', state: 'TX', zip: '', lat: 30.27, lng: -97.74, at: '2027-01-01T00:00:00.000Z', unmatched: true },
    { id: '3', source: 'instagram_waitlist' as const, city: 'Greer', state: 'SC', zip: '29650', lat: 34.94, lng: -82.23, at: '2026-01-01T00:00:00.000Z', unmatched: true },
  ]
  const near = countNear(points, 34.93, -82.22, 15, new Date('2026-10-17T00:00:00.000Z'))
  assert.equal(near.total, 1)
  assert.equal(near.waitlist, 1)
  const top = topUnmatchedAreas(points, new Date('2026-10-17T00:00:00.000Z'))
  assert.equal(top[0].area, 'Austin, TX')
})

test('csv export has a header and no raw patient contact details', () => {
  const csv = doctorsCsv([{
    doctorId: 'd1', name: 'Dr. Ada', city: 'Greer', state: 'SC', tier: 'pro',
    thisMonth: 1, lastMonth: 0, last90: 1, allTime: 1, delivered: 1, acknowledged: 1,
    contacted: 1, booked: 0, startedCare: 0, lastLeadAt: '2027-01-10T15:00:00.000Z',
    medianResponseHours: 2, openStalled: 0, doctorReported: 2, totalFromNeuroChiro: 3,
  }])
  assert.match(csv, /Doctor-reported patients/)
  assert.match(csv, /Total patients from NeuroChiro/)
  assert.equal(csv.includes('patient@'), false)
})

test('doctor-reported patients stay separate from request counts and add into the combined total', () => {
  const rows = buildDoctorLeadRows({
    doctors,
    requests: [
      { id: 'a', doctor_id: 'd1', created_at: '2027-01-10T15:00:00.000Z', status: 'new' },
    ],
    pipeline: [],
    notifications: [],
    texts: [],
    reported: [{ doctor_id: 'd1' }, { doctor_id: 'd1' }],
    now,
  })
  assert.equal(rows[0].allTime, 1)
  assert.equal(rows[0].doctorReported, 2)
  assert.equal(rows[0].totalFromNeuroChiro, 3)
})
