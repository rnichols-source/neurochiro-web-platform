import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { agreementPlainText, commitmentEndDate, hasDash, planSummary, AGREEMENT_SECTIONS } from './text.ts'
import { signatureMatchesName, signedRecordPlainText, validateSignInput } from './sign-input.ts'
import { agreementIdFromReference, agreementPagePath, joinHref, paymentLinkWithAgreement } from './links.ts'
import { aboutSavings, commitmentState, membershipPriceLine, subscriptionCommitmentMetadata } from './commitment.ts'
import { PDFDocument } from 'pdf-lib'
import { signedCopyHtml, signedCopyPdf, type SignedRecord } from './copy.ts'

const ID = '3f2c1d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f'

const good = {
  fullName: 'Jane Smith',
  credentials: 'DC',
  practiceName: 'Smith Family Chiropractic',
  email: 'Jane@Example.com',
  phone: '(864) 555-0100',
  address: '1 Main St',
  city: 'Greenville',
  state: 'SC',
  postalCode: '29601',
  country: 'US',
  website: '',
  instagram: '',
  licenseNumber: '',
  licenseStates: '',
  plan: 'monthly',
  signedName: 'Dr. Jane Smith',
  agreed: true,
  esignConsent: true,
  initialRenewal: true,
  initialLikeness: true,
  initialLiability: true,
  signatureImage: '',
}

describe('membership agreement text', () => {
  const text = agreementPlainText()
  it('follows the house rules', () => {
    assert.equal(hasDash(text), false, 'no em or en dashes')
    assert.equal(/\bcure/i.test(text), false)
    assert.equal(/alignlife/i.test(text), false)
    assert.equal(/https?:\/\/[^\s]*neurochirodirectory/i.test(text), false, 'links use neurochiro.co')
    assert.match(text, /neurochiro\.co/)
  })
  it('covers the commitment, renewal, refunds, law, and e-signature', () => {
    assert.match(text, /6-month minimum commitment/)
    assert.match(text, /renews/)
    assert.match(text, /No refunds or partial refunds/)
    assert.match(text, /governed by the laws of the State of South Carolina/)
    assert.match(text, /signing this Agreement electronically/)
    assert.match(text, /do not guarantee any specific number/)
    assert.match(text, /Google Drive folder/)
    assert.match(text, /within 90 days/)
    assert.match(text, /2 Business Days/)
    assert.match(text, /ESIGN/)
    assert.equal(/You can cancel at any time/i.test(text), false)
    assert.ok(AGREEMENT_SECTIONS.length >= 14)
  })
  it('summarizes the plan', () => {
    assert.equal(planSummary('monthly', '$199 per month'), 'Monthly, $199 per month, 6-month minimum commitment, then month to month')
    assert.match(planSummary('annual', '$1,990 per year'), /^Annual, \$1,990 per year, 12 months paid up front/)
  })
})

describe('commitment dates', () => {
  it('adds six calendar months', () => {
    assert.equal(commitmentEndDate(new Date('2026-12-02T13:18:00Z')).toISOString(), '2027-06-02T13:18:00.000Z')
  })
  it('clamps to the end of a short month', () => {
    assert.equal(commitmentEndDate(new Date('2026-08-31T12:00:00Z')).toISOString(), '2027-02-28T12:00:00.000Z')
  })
  it('reads the state', () => {
    const now = new Date('2027-01-01T00:00:00Z')
    assert.equal(commitmentState('2027-06-02T13:18:00Z', now).inCommitment, true)
    assert.equal(commitmentState('2026-12-01T00:00:00Z', now).inCommitment, false)
    assert.equal(commitmentState('', now).inCommitment, false)
    assert.equal(commitmentState('garbage', now).inCommitment, false)
  })
  it('writes subscription metadata', () => {
    assert.deepEqual(subscriptionCommitmentMetadata({ agreementId: ID, agreementVersion: 'v', commitmentMonths: 6, commitmentEndsAt: null }), {
      agreement_id: ID, agreement_version: 'v', commitment_months: '6', commitment_ends_at: '',
    })
  })
  it('prints public price copy', () => {
    assert.equal(aboutSavings(199, 1990), 'about $400')
    assert.equal(membershipPriceLine({ monthly: 199, annual: 1990, perMonth: '$199/mo', perYear: '$1,990/yr' }), '$199/mo, 6-month commitment, or $1,990/yr, save about $400.')
  })
})

describe('sign input', () => {
  it('accepts a complete signature and sets the commitment', () => {
    const r = validateSignInput(good)
    assert.equal(r.ok, true)
    if (r.ok) {
      assert.equal(r.value.email, 'jane@example.com')
      assert.equal(r.value.commitmentMonths, 6)
      assert.equal(r.value.signatureMethod, 'typed')
    }
    const annual = validateSignInput({ ...good, plan: 'annual' })
    assert.equal(annual.ok && annual.value.commitmentMonths, 0)
  })
  it('requires agreement, e-sign consent, initials, a matching typed name, and contact details', () => {
    assert.equal(validateSignInput({ ...good, agreed: false }).ok, false)
    assert.equal(validateSignInput({ ...good, esignConsent: false }).ok, false)
    assert.equal(validateSignInput({ ...good, initialRenewal: false }).ok, false)
    assert.equal(validateSignInput({ ...good, signedName: 'Someone Else' }).ok, false)
    assert.equal(validateSignInput({ ...good, email: 'nope' }).ok, false)
    assert.equal(validateSignInput({ ...good, plan: 'weekly' }).ok, false)
    assert.equal(validateSignInput({ ...good, signatureImage: 'data:text/html,hi' }).ok, false)
  })
  it('matches names loosely', () => {
    assert.equal(signatureMatchesName('jane  smith', 'Dr. Jane Smith, DC'), true)
    assert.equal(signatureMatchesName('JS', 'JS'), false)
  })
})

describe('links', () => {
  it('builds the page path and the Stripe link', () => {
    assert.equal(agreementPagePath('monthly', 'pro hero!'), '/membership-agreement?plan=monthly&source=prohero')
    const url = paymentLinkWithAgreement('https://buy.stripe.com/bJeeVfb793ZO36e1jC7wA1f', ID, 'jane@example.com')
    assert.match(url, /client_reference_id=agr_3f2c1d4e/)
    assert.match(url, /prefilled_email=jane%40example\.com/)
    assert.equal(agreementIdFromReference(`agr_${ID}`), ID)
    assert.equal(agreementIdFromReference('pro_direct'), null)
    assert.equal(agreementIdFromReference('agr_not-a-uuid'), null)
  })
  it('keeps old tracking on Stripe links and adds source on internal paths', () => {
    assert.equal(joinHref('/membership-agreement?plan=monthly', 'direct'), '/membership-agreement?plan=monthly&source=direct')
    assert.equal(joinHref('https://buy.stripe.com/x', 'direct'), 'https://buy.stripe.com/x?client_reference_id=pro_direct')
    assert.equal(joinHref('', 'direct'), '#')
  })
})

describe('signed copy', () => {
  const record: SignedRecord = {
    id: ID, agreementVersion: '2026-12-02', agreementHash: 'abc', fullName: 'Jane Smith', credentials: 'DC',
    practiceName: 'Smith <Family> Chiropractic', email: 'jane@example.com', phone: '864-555-0100', address: '1 Main St',
    city: 'Greenville', state: 'SC', postalCode: '29601', country: 'US', plan: 'monthly', priceLabel: '$199 per month',
    signedName: 'Jane Smith', signatureMethod: 'typed', signatureImage: null, signedAt: '2026-12-02T13:18:00Z', ip: '1.2.3.4',
    userAgent: 'TestBrowser/1.0', signedPayloadHash: 'def456', agreed: true, esignConsent: true,
    initialRenewal: true, initialLikeness: true, initialLiability: true,
  }
  it('escapes and includes the signature page', () => {
    const html = signedCopyHtml(record)
    assert.match(html, /Smith &lt;Family&gt; Chiropractic/)
    assert.match(html, /December 2, 2026 at 8:18 AM ET/)
    assert.match(html, /6-month minimum commitment/)
    assert.match(html, /Dr\. Ray<br>NeuroChiro<br>/)
    assert.match(html, /Certificate of completion/)
    assert.match(html, /Signed record SHA-256/)
    assert.match(html, /Consent to sign electronically/)
    assert.equal(hasDash(html), false)
  })
  it('renders a PDF with a certificate page', async () => {
    const pdf = await signedCopyPdf(record)
    assert.ok(pdf.length > 2000)
    assert.equal(Buffer.from(pdf.slice(0, 5)).toString(), '%PDF-')
    const doc = await PDFDocument.load(pdf)
    assert.ok(doc.getPageCount() >= 4)
  })
  it('builds a signed-record payload for the hash', () => {
    const parsed = validateSignInput(good)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const payload = signedRecordPlainText({ value: parsed.value, signedAt: '2026-12-02T13:18:00Z', ip: '1.2.3.4' })
    assert.match(payload, /Jane Smith/)
    assert.match(payload, /esignConsent: true/)
    assert.match(payload, /6-month minimum commitment/)
  })
})
