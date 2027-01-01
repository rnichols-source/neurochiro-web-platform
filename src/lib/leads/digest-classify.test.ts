import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classifyDigest, digestHasWork } from './digest-classify.ts'

const now = new Date('2026-12-15T15:00:00.000Z')

test('digest buckets never-acknowledged, voicemail, no answer, not yet, and unreachable doctors', () => {
  const buckets = classifyDigest([
    { id: '1', name: 'A', created_at: '2026-12-14T10:00:00.000Z', status: 'new', doctorEmail: 'doc@example.com', doctorHasAlertPhone: true },
    { id: '2', name: 'B', created_at: '2026-12-10T10:00:00.000Z', status: 'new', contact_outcome: 'will_call_today', outcome_detail: 'voicemail', acknowledged_at: '2026-12-10T12:00:00.000Z', doctorEmail: 'doc@example.com', doctorHasAlertPhone: true },
    { id: '3', name: 'C', created_at: '2026-12-09T10:00:00.000Z', status: 'doctor_unreachable', contact_outcome: 'doctor_unreachable', outcome_detail: 'unreachable', doctorEmail: 'doc@example.com', doctorHasAlertPhone: true },
    { id: '4', name: 'D', created_at: '2026-12-08T10:00:00.000Z', status: 'acknowledged', patient_checkin_response: 'not_yet', doctorEmail: 'doc@example.com', doctorHasAlertPhone: true },
    { id: '5', name: 'E', created_at: '2026-12-14T10:00:00.000Z', status: 'new', doctorEmail: null, doctorHasAlertPhone: false },
    { id: '6', name: 'F', created_at: '2026-12-14T10:00:00.000Z', status: 'spam', doctorEmail: 'doc@example.com', doctorHasAlertPhone: true },
  ], now)
  assert.equal(buckets.neverAcknowledged.map((row) => row.id).join(','), '1,5')
  assert.equal(buckets.voicemailStalls.map((row) => row.id).join(','), '2')
  assert.equal(buckets.noAnswer.map((row) => row.id).join(','), '3')
  assert.equal(buckets.patientNotYet.map((row) => row.id).join(','), '4')
  assert.equal(buckets.unreachableDoctors.map((row) => row.id).join(','), '5')
  assert.equal(digestHasWork(buckets), true)
})
