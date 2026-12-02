import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { goLiveWelcomeEmail, safeReceiptUrl, welcomeDayPart, welcomeHasOtherBookingLink, WELCOME_REPLY_TO } from './welcome-email.ts'

const AFTER_FIVE = new Date('2026-11-16T22:00:00.000Z')
const BEFORE_FIVE = new Date('2026-11-16T21:59:00.000Z')

describe('go-live welcome email', () => {
  it('uses tonight at 5 PM Eastern and today before that', () => {
    assert.equal(welcomeDayPart(AFTER_FIVE), 'tonight')
    assert.equal(welcomeDayPart(BEFORE_FIVE), 'today')
  })

  it('writes Raymond\'s note with the reset-code steps', () => {
    const mail = goLiveWelcomeEmail({
      to: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      practiceName: 'Harbor Nervous System',
      city: 'Greenville',
      area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace',
      at: AFTER_FIVE,
    })
    assert.equal(mail.subject, 'Welcome to NeuroChiro, Dr. Lovelace')
    assert.equal(mail.replyTo, WELCOME_REPLY_TO)
    assert.match(mail.html, /Hi Dr\. Ada,/)
    assert.match(mail.html, /come through tonight/)
    assert.match(mail.html, /Harbor Nervous System/)
    assert.match(mail.html, /in Greenville and across the area/)
    assert.match(mail.html, /https:\/\/neurochiro\.co\/directory\/ada-lovelace/)
    assert.match(mail.html, /reset-password\?email=ada%40example\.com/)
    assert.match(mail.html, /Didn't get the code\? Resend it/)
    assert.match(mail.html, /8-digit code/)
    assert.match(mail.html, /support@neurochirodirectory\.com/)
    assert.match(mail.html, /15 minutes/)
    assert.match(mail.html, /https:\/\/neurochiro\.co\/login/)
    assert.match(mail.html, /neurochiro-onboarding-call/)
    assert.match(mail.html, /NeuroChiro Spotlight interview/)
    assert.match(mail.html, /Weekly Adjustment Instagram Live/)
    assert.equal(welcomeHasOtherBookingLink(mail.html), false)
    assert.doesNotMatch(mail.html, /<h1|<button/i)
    assert.doesNotMatch(mail.html, /auth\/activate/)
  })

  it('drops a missing city and escapes the practice name', () => {
    const mail = goLiveWelcomeEmail({
      to: 'ada@example.com',
      firstName: '',
      lastName: '',
      practiceName: 'Harbor <script>',
      city: '',
      area: 'Greenville County',
      profileUrl: 'https://evil.example/directory/ada',
      at: BEFORE_FIVE,
    })
    assert.equal(mail.subject, 'Welcome to NeuroChiro')
    assert.match(mail.html, /^<p>Hi,<\/p>/)
    assert.match(mail.html, /come through today/)
    assert.match(mail.html, /putting Harbor &lt;script&gt; in front of more families\./)
    assert.doesNotMatch(mail.html, /Greenville County|across the area/)
    assert.match(mail.html, /https:\/\/neurochiro\.co\/directory</)
  })

  it('uses a county when the doctor row has one', () => {
    const mail = goLiveWelcomeEmail({
      to: 'ada@example.com',
      firstName: '',
      lastName: 'Lovelace',
      practiceName: '',
      city: 'Greenville',
      area: 'Greenville County',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace',
      at: BEFORE_FIVE,
    })
    assert.match(mail.html, /Hi Dr\. Lovelace,/)
    assert.match(mail.html, /your practice/)
    assert.match(mail.html, /in Greenville and across Greenville County/)
  })

  it('adds the personal agreement link only when it is a neurochiro.co signing link', () => {
    const base = {
      to: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace', practiceName: 'Harbor', city: 'Greenville', area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace', at: AFTER_FIVE,
    }
    const token = 'a'.repeat(43)
    const url = `https://neurochiro.co/agreement/sign/${token}`
    const withLink = goLiveWelcomeEmail({ ...base, agreementUrl: url })
    assert.match(withLink.html, /Sign your membership agreement \(2 minutes\)/)
    assert.match(withLink.html, new RegExp(`<a href="${url}">${url}</a>`))
    assert.equal(welcomeHasOtherBookingLink(withLink.html), false)
    assert.equal(goLiveWelcomeEmail(base).html.includes('membership agreement'), false)
    assert.equal(goLiveWelcomeEmail({ ...base, agreementUrl: 'https://evil.example/agreement/sign/' + token }).html.includes('membership agreement'), false)
    const fromWww = goLiveWelcomeEmail({ ...base, agreementUrl: `https://www.neurochiro.co/agreement/sign/${token}` })
    assert.match(fromWww.html, new RegExp(`<a href="${url}">${url}</a>`))
    assert.equal(fromWww.html.includes('www.neurochiro.co'), false)
  })

  it('adds a Stripe receipt link and ignores anything else', () => {
    const base = {
      to: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace', practiceName: 'Harbor', city: 'Greenville', area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace', at: AFTER_FIVE,
    }
    const receipt = 'https://invoice.stripe.com/i/acct_test/live_abc'
    const mail = goLiveWelcomeEmail({ ...base, receiptUrl: receipt })
    assert.match(mail.html, /Your receipt/)
    assert.match(mail.html, new RegExp(`href="${receipt}"`))
    assert.equal(welcomeHasOtherBookingLink(mail.html), false)
    assert.equal(goLiveWelcomeEmail({ ...base, receiptUrl: 'https://evil.example/receipt' }).html.includes('Your receipt'), false)
    assert.equal(safeReceiptUrl(receipt), receipt)
    assert.equal(safeReceiptUrl('https://pay.stripe.com/receipts/invoices/abc'), 'https://pay.stripe.com/receipts/invoices/abc')
    assert.equal(safeReceiptUrl('https://evil.example/receipt'), '')
  })

  it('fails the guard only when another Calendly link is present', () => {
    const ok = '<p>NeuroChiro Spotlight interview and Weekly Adjustment Instagram Live</p>'
    assert.equal(welcomeHasOtherBookingLink(ok), false)
    const bad = `${ok}<a href="https://calendly.com/drray-neurochirodirectory/spotlight">book</a>`
    assert.equal(welcomeHasOtherBookingLink(bad), true)
  })
})
