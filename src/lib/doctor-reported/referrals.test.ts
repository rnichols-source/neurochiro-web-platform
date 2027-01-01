import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPatientLabel, isReferralChannel, isReferralStatus } from './referrals.ts'

test('doctor-reported channels and statuses stay on the allowed lists', () => {
  assert.equal(isReferralChannel('instagram'), true)
  assert.equal(isReferralChannel('walk_in'), true)
  assert.equal(isReferralChannel('tiktok'), false)
  assert.equal(isReferralStatus('scheduled'), true)
  assert.equal(isReferralStatus('booked'), false)
})

test('patient label is optional and trimmed', () => {
  assert.equal(cleanPatientLabel('  '), null)
  assert.equal(cleanPatientLabel(' Sue '), 'Sue')
})
