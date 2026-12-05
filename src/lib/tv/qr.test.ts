import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDestination, deviceKind, extractQrTokens, generateCode, isBotAgent, isValidCode, qrUrl, QR_SLIDES, slideFor, summarizeScans, visitorHash,
} from './qr.ts'

test('generated codes are valid and unambiguous', () => {
  let n = 0
  const code = generateCode((max) => (n++ * 7) % max)
  assert.ok(isValidCode(code))
  assert.equal(code.length, 7)
  assert.ok(!/[01ilo]/.test(code))
})

test('isValidCode rejects bad input', () => {
  for (const bad of ['', 'abc', 'ABCDEFG', 'abcdefgh', 'ab0defg', 'ab/defg', null, 12]) assert.equal(isValidCode(bad), false)
})

test('qrUrl is a neurochiro.co short link', () => {
  assert.equal(qrUrl('abc2345'), 'https://neurochiro.co/q/abc2345')
  assert.equal(qrUrl('abc2345', 'https://neurochiro.co/'), 'https://neurochiro.co/q/abc2345')
})

test('extractQrTokens finds placeholders once, in order', () => {
  assert.deepEqual(extractQrTokens('Scan {{QR:jan01-article}} or {{QR:welcome}} and {{QR:jan01-article}}. {{QR:Bad Key}}'), ['jan01-article', 'welcome'])
  assert.deepEqual(extractQrTokens('no tokens'), [])
})

test('unknown slide keys fall back to a profile QR, never a dead code', () => {
  assert.equal(slideFor('jan09-article').kind, 'profile')
  assert.ok(QR_SLIDES.some((s) => s.key === 'closing' && s.capture))
})

test('destination goes to the doctor profile with attribution', () => {
  const url = new URL(buildDestination({ slideKey: 'welcome', kind: 'profile', doctorSlug: 'dr-jane-doe', officeCode: 'janedoe' }))
  assert.equal(url.origin, 'https://neurochiro.co')
  assert.equal(url.pathname, '/directory/dr-jane-doe')
  assert.equal(url.searchParams.get('utm_source'), 'neurochiro_tv')
  assert.equal(url.searchParams.get('utm_campaign'), 'welcome')
  assert.equal(url.searchParams.get('utm_content'), 'janedoe')
})

test('destination falls back to /tv with no listing, and refuses off-site paths', () => {
  assert.equal(new URL(buildDestination({ slideKey: 'welcome', kind: 'profile', officeCode: 'x' })).pathname, '/tv')
  assert.equal(new URL(buildDestination({ slideKey: 'a', kind: 'path', path: '//evil.com/x', officeCode: 'x' })).origin, 'https://neurochiro.co')
  assert.equal(new URL(buildDestination({ slideKey: 'a', kind: 'path', path: '//evil.com/x', officeCode: 'x' })).pathname, '/tv')
  assert.equal(new URL(buildDestination({ slideKey: 'a', kind: 'path', path: '/learn/sleep', officeCode: 'x' })).pathname, '/learn/sleep')
  assert.equal(new URL(buildDestination({ slideKey: 'a', kind: 'profile', doctorSlug: '../x', officeCode: 'x' })).pathname, '/tv')
})

test('bots and devices', () => {
  assert.equal(isBotAgent('Mozilla/5.0 (compatible; Googlebot/2.1)'), true)
  assert.equal(isBotAgent('Slackbot-LinkExpanding 1.0'), true)
  assert.equal(isBotAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari'), false)
  assert.equal(deviceKind('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'), 'ios')
  assert.equal(deviceKind('Mozilla/5.0 (Linux; Android 14)'), 'android')
  assert.equal(deviceKind(null), 'other')
})

test('visitor hash is stable per day and code, and different otherwise', () => {
  const base = { ip: '1.2.3.4', userAgent: 'ua', code: 'abc2345', day: '2027-01-04', secret: 's' }
  assert.equal(visitorHash(base), visitorHash({ ...base }))
  assert.notEqual(visitorHash(base), visitorHash({ ...base, day: '2027-01-05' }))
  assert.notEqual(visitorHash(base), visitorHash({ ...base, ip: '1.2.3.5' }))
  assert.ok(!visitorHash(base).includes('1.2.3.4'))
})

test('summarizeScans skips bots and counts a phone once per slide per day', () => {
  const row = (slideKey: string, visitorHash: string, scannedAt: string, isBot = false) => ({ slideKey, visitorHash, scannedAt, isBot })
  const s = summarizeScans([
    row('welcome', 'a', '2027-01-04T10:00:00Z'),
    row('welcome', 'a', '2027-01-04T10:05:00Z'),
    row('closing', 'a', '2027-01-04T10:06:00Z'),
    row('welcome', 'b', '2027-01-05T10:00:00Z'),
    row('welcome', 'bot', '2027-01-05T10:00:00Z', true),
  ])
  assert.equal(s.scans, 4)
  assert.equal(s.visitors, 3)
  assert.deepEqual(s.byDay, [{ day: '2027-01-04', scans: 3 }, { day: '2027-01-05', scans: 1 }])
  assert.equal(s.bySlide[0].slideKey, 'welcome')
  assert.equal(s.bySlide[0].scans, 3)
})

test('patient segments are registered with neurochiro.co paths or profile targets', () => {
  for (const key of ['recipe-week', 'stretch', 'kids', 'tips', 'questions', 'find-doctor', 'share-doctor']) {
    const slide = QR_SLIDES.find((s) => s.key === key)
    assert.ok(slide, key)
    if (slide.kind === 'path') assert.ok(slide.path?.startsWith('/tv/'), key)
  }
  assert.equal(new URL(buildDestination({ slideKey: 'stretch', kind: 'path', path: '/tv/stretch', officeCode: 'abc' })).pathname, '/tv/stretch')
})
