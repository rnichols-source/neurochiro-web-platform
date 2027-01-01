import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextPipelineStage, pipelineStageForOutcome } from './pipeline-sync.ts'
import { isAckAction, isClosedOutcome, outcomePatch } from './outcomes.ts'

test('doctor outcomes map onto pipeline stages', () => {
  assert.equal(pipelineStageForOutcome('called'), 'contacted')
  assert.equal(pipelineStageForOutcome('booked'), 'scheduled')
  assert.equal(pipelineStageForOutcome('not_a_fit'), 'not_a_fit')
  assert.equal(pipelineStageForOutcome('unreachable'), 'no_answer')
  assert.equal(pipelineStageForOutcome('voicemail'), null)
})

test('pipeline sync advances and never moves started care backward', () => {
  assert.equal(nextPipelineStage('requested', 'contacted'), 'contacted')
  assert.equal(nextPipelineStage('requested', 'scheduled'), 'scheduled')
  assert.equal(nextPipelineStage('started_care', 'contacted'), null)
  assert.equal(nextPipelineStage('scheduled', 'contacted'), null)
  assert.equal(nextPipelineStage('not_a_fit', 'scheduled'), null)
  assert.equal(nextPipelineStage('requested', 'no_answer'), 'no_answer')
})

test('voicemail stays open and not a fit is a real outcome', () => {
  assert.equal(isAckAction('not_a_fit'), true)
  const voicemail = outcomePatch('voicemail', 'email_link', null)
  assert.equal(voicemail.status, 'new')
  assert.equal(voicemail.outcome_detail, 'voicemail')
  assert.equal(isClosedOutcome({ status: 'new', contact_outcome: 'will_call_today', outcome_detail: 'voicemail' }), false)
  const closed = outcomePatch('not_a_fit', 'email_link', null)
  assert.equal(closed.status, 'acknowledged')
  assert.equal(isClosedOutcome({ status: 'acknowledged', contact_outcome: 'not_a_fit', outcome_detail: 'not_a_fit' }), true)
})
