import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { welcomeProfileFor } from './welcome-profile.ts'
import { receiptFromInvoice } from './receipt.ts'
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
    assert.equal(mail.subject, 'Your NeuroChiro profile is live, Dr. Ada')
    assert.equal(mail.replyTo, WELCOME_REPLY_TO)
    assert.match(mail.html, /Hi Dr\. Ada,/)
    assert.match(mail.html, /Your membership is active and your Harbor Nervous System listing is live, so families around Greenville can find you:/)
    assert.doesNotMatch(mail.html, /come through (today|tonight)/)
    assert.match(mail.html, /https:\/\/neurochiro\.co\/directory\/ada-lovelace/)
    assert.match(mail.html, /reset-password\?email=ada%40example\.com/)
    assert.match(mail.html, /use ada@example\.com at <a href="https:\/\/www\.neurochiro\.co\/login\?next=%2Fdoctor%2Fwelcome-videos">/)
    assert.match(mail.html, /Didn't get the code\? Resend it/)
    assert.match(mail.html, /8-digit code/)
    assert.match(mail.html, /support@neurochirodirectory\.com/)
    assert.match(mail.html, /15 minutes/)
    assert.match(mail.html, /https:\/\/www\.neurochiro\.co\/login\?next=%2Fdoctor%2Fwelcome-videos/)
    assert.match(mail.html, /WATCH YOUR ONBOARDING VIDEOS/)
    assert.match(mail.html, /https:\/\/neurochiro\.co\/doctor\/welcome-videos/)
    assert.match(mail.html, /eight short videos, about 9 minutes in all/)
    assert.match(mail.html, /NeuroChiro Spotlight interview/)
    assert.match(mail.html, /Weekly Adjustment Instagram Live/)
    assert.doesNotMatch(mail.html, /neurochiro-onboarding-call|calendly\.com/)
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
    assert.equal(mail.subject, 'Your NeuroChiro profile is live')
    assert.match(mail.html, /^<p>Hi,<\/p>/)
    assert.match(mail.html, /your Harbor &lt;script&gt; listing is live, so families can find you:/)
    assert.doesNotMatch(mail.html, /Greenville County|across the area/)
    assert.match(mail.html, /https:\/\/neurochiro\.co\/directory</)
  })

  it('uses the last name when there is no first name, and a plain listing line when there is no practice name', () => {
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
    assert.equal(mail.subject, 'Your NeuroChiro profile is live, Dr. Lovelace')
    assert.match(mail.html, /Hi Dr\. Lovelace,/)
    assert.match(mail.html, /and your listing is live, so families around Greenville can find you:/)
  })

  it('adds the personal agreement link only when it is a neurochiro.co signing link', () => {
    const base = {
      to: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace', practiceName: 'Harbor', city: 'Greenville', area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace', at: AFTER_FIVE,
    }
    const token = 'a'.repeat(43)
    const url = `https://neurochiro.co/agreement/sign/${token}`
    const withLink = goLiveWelcomeEmail({ ...base, agreementUrl: url })
    assert.match(withLink.html, /SIGN YOUR MEMBERSHIP AGREEMENT \(2 MINUTES\)/)
    assert.match(withLink.html, new RegExp(`<a href="${url}">${url}</a>`))
    assert.equal(welcomeHasOtherBookingLink(withLink.html), false)
    assert.equal(goLiveWelcomeEmail(base).html.includes('membership agreement'), false)
    assert.equal(goLiveWelcomeEmail({ ...base, agreementUrl: 'https://evil.example/agreement/sign/' + token }).html.includes('membership agreement'), false)
    const fromWww = goLiveWelcomeEmail({ ...base, agreementUrl: `https://www.neurochiro.co/agreement/sign/${token}` })
    assert.match(fromWww.html, new RegExp(`<a href="${url}">${url}</a>`))
    assert.equal(fromWww.html.includes('www.neurochiro.co/agreement'), false)
  })

  it('adds a Stripe receipt link and ignores anything else', () => {
    const base = {
      to: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace', practiceName: 'Harbor', city: 'Greenville', area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace', at: AFTER_FIVE,
    }
    const receipt = 'https://invoice.stripe.com/i/acct_test/live_abc'
    const mail = goLiveWelcomeEmail({ ...base, receiptUrl: receipt })
    assert.match(mail.html, /YOUR RECEIPT/)
    assert.match(mail.html, new RegExp(`href="${receipt}"`))
    assert.equal(welcomeHasOtherBookingLink(mail.html), false)
    assert.equal(goLiveWelcomeEmail({ ...base, receiptUrl: 'https://evil.example/receipt' }).html.includes('YOUR RECEIPT'), false)
    assert.equal(safeReceiptUrl(receipt), receipt)
    assert.equal(safeReceiptUrl('https://pay.stripe.com/receipts/invoices/abc'), 'https://pay.stripe.com/receipts/invoices/abc')
    assert.equal(safeReceiptUrl('https://evil.example/receipt'), '')
  })

  it('fails the guard when any Calendly link is present', () => {
    const ok = '<p>NeuroChiro Spotlight interview and Weekly Adjustment Instagram Live</p>'
    assert.equal(welcomeHasOtherBookingLink(ok), false)
    const bad = `${ok}<a href="https://calendly.com/drray-neurochirodirectory/spotlight">book</a>`
    assert.equal(welcomeHasOtherBookingLink(bad), true)
  })

  const KENT_ROW = {
    first_name: 'Kent',
    last_name: 'Replogle',
    clinic_name: 'Crossroads Chiropractic',
    address: '1 Main St, Nashville, TN 37221',
    latitude: 36.1,
    longitude: -86.9,
    booking_url: 'https://crossroads.example/book',
    website_url: 'https://crossroads.example',
    photo_url: 'https://img.example/kent.jpg',
    bio: 'Kent bio',
    philosophy: 'Philosophy',
    specialties: ['Pediatric', 'Prenatal'],
    insurance_networks: ['Aetna'],
    faq: [{ q: 'a', a: 'b' }],
    gallery_images: ['https://img.example/office.jpg'],
    instagram_url: 'https://www.instagram.com/crossroads4health/',
    first_visit_price: '$120',
    hours: 'Mon to Fri 9 to 5',
    co_owners: [
      { name: 'Dr. Kent Replogle', photo_url: 'https://img.example/kent.jpg', bio: 'Kent bio' },
      { name: 'Dr. Jocelyn Redlinski', photo_url: 'https://img.example/joc.jpg', bio: 'Joc bio' },
    ],
  }

  it('reads a built profile the way Member Onboarding describes it', () => {
    const profile = welcomeProfileFor(KENT_ROW)
    assert.deepEqual(profile.coOwners, ['Dr. Jocelyn'])
    assert.equal(profile.fromWebsite, true)
    assert.ok(profile.built.includes('address and map pin'))
    assert.ok(profile.built.includes('both of your photos and bios'))
    assert.ok(profile.built.includes('Dr. Jocelyn as your co-owner'))
    assert.ok(profile.built.includes('your FAQ'))
    assert.ok(profile.built.includes('office photos'))
    assert.ok(profile.built.includes('your Instagram'))
    assert.deepEqual(profile.checks, ['I listed $120 as the first visit price, so let me know if that has changed.'])
  })

  it('builds the full welcome from the profile, receipt and agreement, in Member Onboarding order', () => {
    const token = 'b'.repeat(43)
    const receipt = receiptFromInvoice({
      hosted_invoice_url: 'https://invoice.stripe.com/i/acct_x/live_abc?s=ap',
      number: 'E57PF3JG-0001',
      amount_paid: 19900,
      currency: 'usd',
      lines: { data: [{ amount: 19900, description: '1 \u00d7 NeuroChiro Pro Monthly (at $199.00 / month)', period: { start: 1796238235, end: 1798916635 } }] },
    })
    const mail = goLiveWelcomeEmail({
      to: 'drkent@crossroads4health.com', firstName: 'Kent', lastName: 'Replogle', practiceName: 'Crossroads Chiropractic', city: 'Nashville', area: '',
      profileUrl: 'https://neurochiro.co/directory/kent-replogle-d-c-mx6eh4it', at: AFTER_FIVE,
      agreementUrl: `https://neurochiro.co/agreement/sign/${token}`, receipt, profile: welcomeProfileFor(KENT_ROW),
    })
    assert.equal(mail.subject, 'Your NeuroChiro profile is live, Dr. Kent')
    assert.match(mail.html, /so families around Nashville can find you and Dr\. Jocelyn:/)
    assert.match(mail.html, /I built the listing from your website: address and map pin, booking link, both of your photos and bios, Dr\. Jocelyn as your co-owner/)
    assert.match(mail.html, /One thing to check: I listed \$120 as the first visit price/)
    assert.match(mail.html, /eight short videos, about 9 minutes in all, that walk you through everything, and Dr\. Jocelyn is welcome to watch them too/)
    assert.match(mail.html, /That's \$199 for NeuroChiro Pro Monthly \(invoice E57PF3JG-0001\), billed monthly\. Your next renewal is January 2, 2027\./)
    const order = ['SIGN YOUR MEMBERSHIP AGREEMENT', 'LOGGING IN', 'WATCH YOUR ONBOARDING VIDEOS', 'YOUR RECEIPT', 'Talk soon,'].map((word) => mail.html.indexOf(word))
    assert.ok(order.every((place) => place > 0))
    assert.deepEqual([...order].sort((a, b) => a - b), order)
    assert.match(mail.html, /Talk soon,<br>Dr\. Ray<\/p>$/)
    assert.equal(welcomeHasOtherBookingLink(mail.html), false)
    assert.doesNotMatch(mail.html, /[\u2013\u2014]|alignlife|community member/i)
    assert.doesNotMatch(mail.html, /YOUR FIRST WEEK/)
  })

  it('lists the clinic name as built only when the build found it on the website', () => {
    assert.equal(welcomeProfileFor(KENT_ROW).built.includes('your clinic name'), false)
    assert.equal(welcomeProfileFor(KENT_ROW, ['address', 'faq']).built.includes('your clinic name'), false)
    const found = welcomeProfileFor(KENT_ROW, ['clinic_name', 'address'])
    assert.equal(found.built[0], 'your clinic name')
    const fromCheckout = welcomeProfileFor({ first_name: 'Ada', clinic_name: 'Harbor', city: 'Greenville' })
    assert.deepEqual(fromCheckout.built, [])
    assert.equal(fromCheckout.fromWebsite, false)
  })

  it('adds the first week section only when asked', () => {
    const base = {
      to: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace', practiceName: 'Harbor', city: 'Greenville', area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace', at: AFTER_FIVE,
    }
    assert.doesNotMatch(goLiveWelcomeEmail(base).html, /YOUR FIRST WEEK/)
    const on = goLiveWelcomeEmail({ ...base, firstWeek: true })
    assert.match(on.html, /YOUR FIRST WEEK/)
    assert.match(on.html, /@neurochirodirectory/)
    assert.doesNotMatch(on.html, /[\u2013\u2014]/)
  })

  it('asks for what is missing instead of guessing', () => {
    const profile = welcomeProfileFor({ first_name: 'Ada', clinic_name: 'Harbor', city: 'Greenville' })
    assert.equal(profile.fromWebsite, false)
    assert.deepEqual(profile.coOwners, [])
    assert.equal(profile.checks.length, 3)
    assert.match(profile.checks.join(' '), /first visit price/)
    assert.match(profile.checks.join(' '), /office hours/)
    assert.match(profile.checks.join(' '), /Instagram/)
    const mail = goLiveWelcomeEmail({
      to: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace', practiceName: 'Harbor', city: 'Greenville', area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace', at: AFTER_FIVE, profile,
    })
    assert.match(mail.html, /A few things to check:/)
    assert.doesNotMatch(mail.html, /your clinic name/)
  })
})
