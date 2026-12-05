import assert from 'node:assert/strict'
import test from 'node:test'
import { cleanShareQuery, isSafeSlug, patientProfileUrl, patientShareMessage, smsHref } from './patient-share.ts'

const doc = { name: 'Dr. Jane Smith', clinic: 'Peak Family Chiropractic', place: 'Denver, CO', slug: 'jane-smith' }

test('the profile link is on neurochiro.co and tagged by channel and mode', () => {
  assert.equal(
    patientProfileUrl('jane-smith', 'mine', 'sms'),
    'https://neurochiro.co/directory/jane-smith?utm_source=patient_share&utm_medium=sms&utm_campaign=my_doctor&utm_content=jane-smith',
  )
  assert.ok(patientProfileUrl('jane-smith', 'family', 'copy').includes('utm_campaign=family_finder'))
})

test('a bad slug falls back to the directory, never an off-site or odd path', () => {
  for (const bad of ['../x', 'a/b', 'A B', '', 'x?y=1']) {
    const url = patientProfileUrl(bad, 'mine', 'share')
    assert.ok(url.startsWith('https://neurochiro.co/directory?utm_source=patient_share'), url)
  }
  assert.equal(isSafeSlug('jane-smith'), true)
  assert.equal(isSafeSlug('Jane'), false)
})

test('share your chiropractor message is friendly and names the doctor, practice and place', () => {
  const text = patientShareMessage(doc, 'mine', 'sms')
  assert.ok(text.startsWith('Hi! I go to Dr. Jane Smith at Peak Family Chiropractic in Denver, CO and thought of you.'))
  assert.ok(text.endsWith('https://neurochiro.co/directory/jane-smith?utm_source=patient_share&utm_medium=sms&utm_campaign=my_doctor&utm_content=jane-smith'))
})

test('family finder message is about a doctor found for someone else', () => {
  const text = patientShareMessage(doc, 'family', 'copy')
  assert.ok(text.startsWith('Hi! I found a nervous system chiropractor in Denver, CO for you: Dr. Jane Smith at Peak Family Chiropractic.'))
})

test('a practice listing does not repeat its own name, and a missing place is left out', () => {
  const text = patientShareMessage({ name: 'Peak Family Chiropractic', clinic: 'Peak Family Chiropractic', place: '', slug: 'peak' }, 'mine', 'sms')
  assert.ok(text.startsWith('Hi! I go to Peak Family Chiropractic and thought of you.'))
})

test('messages have no dashes, no other domains, no claims', () => {
  for (const mode of ['mine', 'family'] as const) {
    const text = patientShareMessage(doc, mode, 'sms')
    assert.equal(/[\u2013\u2014]/.test(text), false)
    assert.equal(/neurochirodirectory|cure|heal|treat/i.test(text), false)
    assert.equal(text.match(/https?:\/\/[^\s/]+/g)?.every((host) => host === 'https://neurochiro.co'), true)
  }
})

test('sms links use the syntax each phone reads', () => {
  assert.equal(smsHref('Hi', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'sms:&body=Hi')
  assert.equal(smsHref('Hi', 'Mozilla/5.0 (Linux; Android 14)'), 'sms:?body=Hi')
})

test('typed searches are cleaned and capped', () => {
  assert.equal(cleanShareQuery("  Boise,  ID;(x) "), 'Boise ID x')
  assert.equal(cleanShareQuery("O'Brien-Smith"), "O'Brien-Smith")
  assert.equal(cleanShareQuery('a'.repeat(100)).length, 60)
})
