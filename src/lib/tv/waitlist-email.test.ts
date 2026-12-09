import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TV_LAUNCH_EMAIL_SUBJECT, launchWaitlistEmailHtml, launchWaitlistEmailText } from './waitlist-email.ts'

test('the Jan 1 waitlist email names the launch, founding spots and the /tv link, with no dashes', () => {
  const html = launchWaitlistEmailHtml({ firstName: 'Pat', siteBase: 'https://neurochiro.co' })
  const text = launchWaitlistEmailText({ firstName: 'Pat' })
  for (const body of [html, text, TV_LAUNCH_EMAIL_SUBJECT]) {
    assert.ok(!/[\u2013\u2014]/.test(body))
    assert.ok(body.includes('January 1, 2027') || body === TV_LAUNCH_EMAIL_SUBJECT)
  }
  assert.ok(html.includes('https://neurochiro.co/tv'))
  assert.ok(html.includes('first 50'))
  assert.ok(text.includes('https://neurochiro.co/tv'))
  assert.ok(text.includes('Members pay Basic $29/mo or $290/yr and Custom $99/mo or $990/yr'))
  assert.ok(text.includes('Non-members pay Basic $49/mo or $490/yr and Custom $149/mo or $1,490/yr'))
  assert.ok(text.includes('whether or not you are a NeuroChiro member'))
  assert.ok(text.includes('added to the same checkout'))
  assert.ok(TV_LAUNCH_EMAIL_SUBJECT.includes('NeuroChiro TV'))
})
