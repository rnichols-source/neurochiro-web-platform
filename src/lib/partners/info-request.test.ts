import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanInfoRequest, noticeEmail, partnerEmail } from './info-request.ts'

test('request info needs a name and a valid email, and opt-in defaults to off', () => {
  assert.deepEqual(cleanInfoRequest({ name: '', email: 'a@b.co' }), { error: 'Add your name.' })
  assert.deepEqual(cleanInfoRequest({ name: 'Dr. A', email: 'nope' }), { error: 'Add a valid email address.' })
  const ok = cleanInfoRequest({ name: ' Dr. A ', email: 'A@B.co', clinic: '', message: 'Hi' })
  assert.ok(!('error' in ok))
  if (!('error' in ok)) {
    assert.equal(ok.shareContact, false)
    assert.equal(ok.email, 'a@b.co')
  }
})

test('partner email names the doctor only after opt-in', () => {
  const base = { name: 'Dr. Jane Q', email: 'jane@example.com', clinic: 'Q Chiro', message: 'Pricing?' }
  const hidden = partnerEmail('Acme', { ...base, shareContact: false }, 'https://www.neurochiro.co/vendor/dashboard')
  assert.doesNotMatch(hidden.html + hidden.subject, /Jane|jane@example\.com|Q Chiro|Pricing/)
  const shared = partnerEmail('Acme', { ...base, shareContact: true }, 'https://www.neurochiro.co/vendor/dashboard')
  assert.match(shared.html, /Dr\. Jane Q/)
  assert.match(shared.html, /jane@example\.com/)
  assert.match(shared.html, /Q Chiro/)
})

test('emails escape html and use no long dashes', () => {
  const req = { name: '<b>x</b>', email: 'x@y.co', clinic: '', message: 'a\nb', shareContact: true }
  const all = [partnerEmail('A', req, 'u'), noticeEmail('A', req, 'p@q.co', true)].map((m) => m.html).join('')
  assert.doesNotMatch(all, /<b>x<\/b>/)
  assert.doesNotMatch(all, /[\u2013\u2014]/)
})
