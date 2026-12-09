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

import { resolveScanTarget } from './qr.ts'

const base = { slideKey: 'welcome', kind: 'profile' as const, officeCode: 'foundry-ab12', capture: false }

test('a member office keeps the profile and the note form', () => {
  const t = resolveScanTarget({ ...base, doctorSlug: 'dr-a', isMemberOffice: true, links: { website: 'https://a.com/' } })
  assert.equal(t.kind, 'url')
  assert.ok(t.kind === 'url' && new URL(t.url).pathname === '/directory/dr-a')
  assert.equal(resolveScanTarget({ ...base, slideKey: 'closing', capture: true, doctorSlug: 'dr-a', isMemberOffice: true, links: {} }).kind, 'capture')
})

test('a non-member office sends member-page slides to its booking link, then its website, then /tv', () => {
  for (const slideKey of ['welcome', 'closing', 'review', 'share-doctor', 'find-doctor']) {
    const input = { ...base, slideKey, kind: slideKey === 'find-doctor' ? ('path' as const) : ('profile' as const), path: '/tv/find', capture: slideKey === 'closing', doctorSlug: null, isMemberOffice: false }
    assert.deepEqual(resolveScanTarget({ ...input, links: { bookingUrl: 'https://b.com/book', website: 'https://w.com/' } }), { kind: 'url', url: 'https://b.com/book' })
    assert.deepEqual(resolveScanTarget({ ...input, links: { website: 'https://w.com/' } }), { kind: 'url', url: 'https://w.com/' })
    const none = resolveScanTarget({ ...input, links: {} })
    assert.ok(none.kind === 'url' && new URL(none.url).pathname === '/tv')
  }
})

test('review, booking and social slides use the link the office gave, and only https', () => {
  const links = { googleReviewUrl: 'https://g.page/r/x/review', instagramUrl: 'https://www.instagram.com/f', bookingUrl: 'https://b.com/' }
  assert.deepEqual(resolveScanTarget({ ...base, slideKey: 'review', doctorSlug: 'dr-a', isMemberOffice: true, links }), { kind: 'url', url: 'https://g.page/r/x/review' })
  assert.deepEqual(resolveScanTarget({ ...base, slideKey: 'instagram', doctorSlug: null, isMemberOffice: false, links }), { kind: 'url', url: 'https://www.instagram.com/f' })
  const t = resolveScanTarget({ ...base, slideKey: 'review', doctorSlug: 'dr-a', isMemberOffice: true, links: { googleReviewUrl: 'http://insecure.com' } })
  assert.ok(t.kind === 'url' && t.url.startsWith('https://neurochiro.co/directory/dr-a'))
})

test('recipes and other neurochiro.co pages work the same for every office', () => {
  const t = resolveScanTarget({ ...base, slideKey: 'recipe-week', kind: 'path', path: '/tv/recipes', doctorSlug: null, isMemberOffice: false, links: { website: 'https://w.com/' } })
  assert.ok(t.kind === 'url' && new URL(t.url).pathname === '/tv/recipes')
})
