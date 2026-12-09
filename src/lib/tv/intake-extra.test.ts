import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanUrl, notesWithExtra, parseExtra, socialUrl, EMPTY_EXTRA } from './intake-extra.ts'

test('links must be https, bare domains get https, anything risky is dropped', () => {
  assert.equal(cleanUrl('foundrychiro.janeapp.com'), 'https://foundrychiro.janeapp.com/')
  assert.equal(cleanUrl('https://g.page/r/abc/review'), 'https://g.page/r/abc/review')
  for (const bad of ['javascript:alert(1)', 'http://example.com', 'data:text/html,hi', 'not a url', '', null, 'localhost']) assert.equal(cleanUrl(bad), null)
})

test('social handles and profile links become full links on the right site only', () => {
  assert.equal(socialUrl('@thefoundry', 'instagram'), 'https://www.instagram.com/thefoundry')
  assert.equal(socialUrl('https://www.facebook.com/TheFoundry', 'facebook'), 'https://www.facebook.com/TheFoundry')
  assert.equal(socialUrl('https://evil.com/instagram.com', 'instagram'), null)
  assert.equal(socialUrl('', 'facebook'), null)
})

test('parseExtra cleans every field and caps photos', () => {
  const e = parseExtra({ bookingUrl: 'http://x.com', googleReviewUrl: 'g.page/r/x', hours: ' Mon 9 to 5 ', photoPaths: ['a', 'b', 3, 'c', 'd', 'e', 'f', 'g'] })
  assert.equal(e.bookingUrl, null)
  assert.equal(e.googleReviewUrl, 'https://g.page/r/x')
  assert.equal(e.hours, 'Mon 9 to 5')
  assert.equal(e.photoPaths.length, 6)
})

test('notes keep what the office typed and replace the generated block', () => {
  const a = notesWithExtra('Deliver after 2pm', { ...EMPTY_EXTRA, bookingUrl: 'https://b.com/' })
  assert.ok(a!.startsWith('Deliver after 2pm'))
  assert.ok(a!.includes('Booking link: https://b.com/'))
  const b = notesWithExtra(a, { ...EMPTY_EXTRA, hours: 'Mon 9 to 5' })!
  assert.ok(b.includes('Deliver after 2pm') && b.includes('Hours: Mon 9 to 5') && !b.includes('Booking link'))
  assert.equal(notesWithExtra(null, EMPTY_EXTRA), null)
})
