import assert from 'node:assert/strict'
import test from 'node:test'
import { areaShareMessage, doctorShareMessage, shareCampaign, smsHref } from './share.ts'

const doc = { name: 'Dr. Jane Smith', clinic: 'Peak Family Chiropractic', place: 'Denver, CO', slug: 'jane-smith' }

test('doctor share message names the doctor, practice, place, and a tagged neurochiro.co link', () => {
  const text = doctorShareMessage(doc, 'sms', 'ray-nichols')
  assert.equal(
    text,
    "Here's a nervous system chiropractor near you from the NeuroChiro network: Dr. Jane Smith at Peak Family Chiropractic in Denver, CO. You can see their profile and request an appointment here: https://neurochiro.co/directory/jane-smith?utm_source=doctor_share&utm_medium=sms&utm_campaign=ray-nichols",
  )
  assert.equal(/[\u2013\u2014]/.test(text), false)
  assert.equal(text.includes('neurochirodirectory'), false)
  assert.equal(/\bcure/i.test(text), false)
})

test('practice listings do not repeat the practice name', () => {
  const text = doctorShareMessage({ ...doc, name: 'Peak Family Chiropractic' }, 'copy', null)
  assert.ok(text.includes(': Peak Family Chiropractic in Denver, CO.'))
  assert.ok(text.includes('utm_medium=copy&utm_campaign=member'))
})

test('area fallback points to the directory search for that place', () => {
  const text = areaShareMessage('Boise, ID', 'share', 'Dr Ray!')
  assert.ok(text.includes('https://neurochiro.co/directory?location=Boise%2C%20ID&utm_source=doctor_share&utm_medium=share&utm_campaign=dr-ray'))
  assert.equal(shareCampaign('  '), 'member')
})

test('sms links use the body syntax each phone reads', () => {
  assert.equal(smsHref('Hi there', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'sms:&body=Hi%20there')
  assert.equal(smsHref('Hi there', 'Mozilla/5.0 (Linux; Android 14; Pixel 8)'), 'sms:?body=Hi%20there')
})
