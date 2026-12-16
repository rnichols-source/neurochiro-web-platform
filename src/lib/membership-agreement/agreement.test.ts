import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, it } from 'node:test'
import { agreementPlainText, agreementPlainTextForVersion, AGREEMENT_VERSION, commitmentEndDate, hasDash, planSummary, AGREEMENT_SECTIONS } from './text.ts'
import { signatureMatchesName, signedRecordPlainText, validateSignInput } from './sign-input.ts'
import { joinHref } from './links.ts'
import { aboutSavings, commitmentState, membershipPriceLine } from './commitment.ts'
import { commitmentMetadataForSubscription } from './commitment-meta.ts'
import { agreementStatus, matchesFilter, parseFilter, requiredFrom } from './status.ts'
import { canonicalizeSigningUrl, looksLikeToken, newSigningToken, publicSigningOrigin, signingPath, signingUrl } from './tokens.ts'
import { welcomeAgreementDetail, welcomeAgreementHtml, welcomeAgreementLine } from './welcome-copy.ts'
import { AGREEMENT_PUBLIC_URL, checkoutConsentParams, submitNote, termsAcceptanceMessage } from './checkout-consent.ts'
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
    assert.match(text, /Google Drive/)
    assert.match(text, /\$99/)
    assert.match(text, /\$249/)
    assert.match(text, /\$499/)
    assert.match(text, /3 clips a month/)
    assert.match(text, /within 90 days/)
    assert.match(text, /2 Business Days/)
    assert.match(text, /ESIGN/)
    assert.equal(/You can cancel at any time/i.test(text), false)
    assert.ok(AGREEMENT_SECTIONS.length >= 14)
  })
  it('describes onboarding videos, not a scheduled call', () => {
    assert.equal(AGREEMENT_VERSION, '2026-12-16')
    assert.match(text, /Version 2026-12-16/)
    assert.match(text, /eight short onboarding videos in your portal/)
    assert.match(text, /Onboarding videos and interviews/)
    assert.match(text, /Spotlight interview/)
    assert.match(text, /Weekly Adjustment/)
    assert.equal(/30-minute onboarding call/i.test(text), false)
    assert.equal(/scheduling link in your welcome email/i.test(text), false)
  })
  it('keeps the archived 2026-12-02c wording and hash', () => {
    const archived = agreementPlainTextForVersion('2026-12-02c')
    assert.ok(archived)
    assert.match(archived, /Version 2026-12-02c/)
    assert.match(archived, /30-minute onboarding call/)
    assert.match(archived, /scheduling link in your welcome email/)
    assert.equal(/eight short onboarding videos/i.test(archived), false)
    const hash = createHash('sha256').update(archived, 'utf8').digest('hex')
    assert.equal(hash, 'd28642d1178b53b303b524a2b1ff7aa0b261b5292aa625ef2c1a6946af7a81f3')
    assert.equal(agreementPlainTextForVersion('no-such-version'), null)
  })
  it('summarizes the plan', () => {
    assert.equal(planSummary('monthly', '$99 per month'), 'Monthly, $99 per month, 6-month minimum commitment, then month to month')
    assert.match(planSummary('annual', '$990 per year'), /^Annual, \$990 per year, 12 months paid up front/)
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

describe('join links', () => {
  it('keeps old tracking on Stripe links and adds source on internal paths', () => {
    assert.equal(joinHref('/somewhere?plan=monthly', 'direct'), '/somewhere?plan=monthly&source=direct')
    assert.equal(joinHref('https://buy.stripe.com/x', 'direct'), 'https://buy.stripe.com/x?client_reference_id=pro_direct')
    assert.equal(joinHref('', 'direct'), '#')
  })
})

describe('commitment metadata on the subscription', () => {
  const start = Date.UTC(2026, 11, 2, 13, 18) / 1000
  it('starts at the subscription start date for monthly plans', () => {
    const meta = commitmentMetadataForSubscription({ interval: 'month', startDate: start, metadata: {} })
    assert.deepEqual(meta, {
      commitment_months: '6',
      commitment_starts_at: '2026-12-02T13:18:00.000Z',
      commitment_ends_at: '2027-06-02T13:18:00.000Z',
    })
  })
  it('never applies to annual plans, existing commitments, opt-outs, or a missing start', () => {
    assert.equal(commitmentMetadataForSubscription({ interval: 'year', startDate: start }), null)
    assert.equal(commitmentMetadataForSubscription({ interval: 'month', startDate: start, metadata: { commitment_ends_at: '2027-01-01T00:00:00Z' } }), null)
    assert.equal(commitmentMetadataForSubscription({ interval: 'month', startDate: start, metadata: { commitment_months: '0' } }), null)
    assert.equal(commitmentMetadataForSubscription({ interval: 'month', startDate: null }), null)
  })
})

describe('signing tokens', () => {
  it('makes long unguessable tokens and recognizes them', () => {
    const a = newSigningToken()
    const b = newSigningToken()
    assert.notEqual(a, b)
    assert.equal(looksLikeToken(a), true)
    assert.equal(a.length >= 43, true)
    assert.equal(looksLikeToken('short'), false)
    assert.equal(looksLikeToken('x'.repeat(31)), false)
    assert.equal(looksLikeToken('has spaces and symbols!!!!!!!!!!!!!!!!!!!!!!!!!!!'), false)
    assert.equal(looksLikeToken(null), false)
  })
  it('builds neurochiro.co links', () => {
    assert.equal(signingPath('abc'), '/agreement/sign/abc')
    assert.equal(signingUrl('abc', 'https://neurochiro.co/'), 'https://neurochiro.co/agreement/sign/abc')
  })
  it('rewrites www and preview hosts to neurochiro.co, and keeps localhost', () => {
    const token = 'b'.repeat(43)
    assert.equal(publicSigningOrigin('https://www.neurochiro.co/'), 'https://neurochiro.co')
    assert.equal(signingUrl(token, 'https://www.neurochiro.co'), `https://neurochiro.co/agreement/sign/${token}`)
    assert.equal(signingUrl(token, 'https://master-neurochiro-mdnr.vercel.app'), `https://neurochiro.co/agreement/sign/${token}`)
    assert.equal(signingUrl(token, 'http://localhost:3000'), `http://localhost:3000/agreement/sign/${token}`)
    assert.equal(canonicalizeSigningUrl(`https://www.neurochiro.co/agreement/sign/${token}/`), `https://neurochiro.co/agreement/sign/${token}`)
    assert.equal(canonicalizeSigningUrl(`https://evil.example/agreement/sign/${token}`), '')
  })
})

describe('agreement status', () => {
  const now = new Date('2026-12-20T12:00:00Z')
  const from = '2026-12-02T05:00:00.000Z'
  it('shows Signed once signed and never flags', () => {
    const s = agreementStatus({ signedAt: '2026-12-10T00:00:00Z', sentAt: '2026-12-05T00:00:00Z', paidAt: '2026-12-05T00:00:00Z' }, now, from)
    assert.equal(s.label, 'Signed')
    assert.equal(s.reminder, null)
  })
  it('flags unsigned members at 3 and 7 days from the sent date', () => {
    const base = { signedAt: null, paidAt: '2026-12-03T00:00:00Z' }
    assert.equal(agreementStatus({ ...base, sentAt: '2026-12-19T12:00:00Z' }, now, from).reminder, null)
    assert.equal(agreementStatus({ ...base, sentAt: '2026-12-17T12:00:00Z' }, now, from).reminder, 3)
    assert.equal(agreementStatus({ ...base, sentAt: '2026-12-12T12:00:00Z' }, now, from).reminder, 7)
  })
  it('counts from payment when the link was never sent', () => {
    const s = agreementStatus({ signedAt: null, sentAt: null, paidAt: '2026-12-10T00:00:00Z' }, now, from)
    assert.equal(s.neverSent, true)
    assert.equal(s.reminder, 7)
  })
  it('does not chase members who paid before the agreement started', () => {
    const s = agreementStatus({ signedAt: null, sentAt: null, paidAt: '2026-11-01T00:00:00Z' }, now, from)
    assert.equal(s.label, 'Not signed')
    assert.equal(s.required, false)
    assert.equal(s.reminder, null)
  })
  it('filters', () => {
    const unsigned = agreementStatus({ signedAt: null, sentAt: null, paidAt: '2026-12-10T00:00:00Z' }, now, from)
    const signed = agreementStatus({ signedAt: '2026-12-11T00:00:00Z', sentAt: null, paidAt: '2026-12-10T00:00:00Z' }, now, from)
    assert.equal(matchesFilter(unsigned, 'unsigned'), true)
    assert.equal(matchesFilter(signed, 'unsigned'), false)
    assert.equal(matchesFilter(signed, 'signed'), true)
    assert.equal(matchesFilter(unsigned, 'overdue'), true)
    assert.equal(parseFilter('nonsense'), 'all')
    assert.equal(parseFilter('unsigned'), 'unsigned')
  })
  it('reads the required-from setting', () => {
    assert.equal(requiredFrom({}), '2026-12-02T05:00:00.000Z')
    assert.equal(requiredFrom({ MEMBERSHIP_AGREEMENT_REQUIRED_FROM: '2027-01-01T00:00:00Z' }), '2027-01-01T00:00:00.000Z')
    assert.equal(requiredFrom({ MEMBERSHIP_AGREEMENT_REQUIRED_FROM: 'junk' }), '2026-12-02T05:00:00.000Z')
  })
})

describe('welcome email block', () => {
  const url = 'https://neurochiro.co/agreement/sign/abc'
  it('has the link and no dashes', () => {
    assert.equal(welcomeAgreementLine(url), `Sign your membership agreement (2 minutes): ${url}`)
    for (const plan of [null, 'monthly', 'annual'] as const) {
      assert.equal(hasDash(welcomeAgreementDetail(plan)), false)
      const html = welcomeAgreementHtml(url, plan)
      assert.equal(hasDash(html.replace(/<[^>]+>/g, ' ')), false)
      assert.match(html, /agreement\/sign\/abc/)
    }
  })
})

describe('checkout consent', () => {
  it('always shows a note that links the public agreement, even with the checkbox off', () => {
    const params = checkoutConsentParams('monthly', {})
    assert.equal(params.consent_collection, undefined)
    assert.match(params.custom_text.submit.message, /neurochiro\.co\/membership-agreement/)
    assert.match(params.custom_text.submit.message, /6-month/)
    assert.equal(params.custom_text.terms_of_service_acceptance, undefined)
  })
  it('adds the Stripe terms checkbox only when switched on', () => {
    const params = checkoutConsentParams('annual', { MEMBERSHIP_CHECKOUT_TERMS: 'true' })
    assert.deepEqual(params.consent_collection, { terms_of_service: 'required' })
    assert.match(params.custom_text.terms_of_service_acceptance?.message || '', new RegExp(AGREEMENT_PUBLIC_URL.replace(/[.]/g, '\\.')))
    assert.equal(checkoutConsentParams('annual', { MEMBERSHIP_CHECKOUT_TERMS: 'false' }).consent_collection, undefined)
  })
  it('has no dashes and fits Stripe length limits', () => {
    for (const plan of ['monthly', 'annual'] as const) {
      assert.equal(hasDash(submitNote(plan)), false)
      assert.equal(hasDash(termsAcceptanceMessage(plan)), false)
      assert.equal(submitNote(plan).length < 1200, true)
    }
  })
})

describe('signed copy', () => {
  const record: SignedRecord = {
    id: ID, agreementVersion: '2026-12-02c', agreementHash: 'abc', fullName: 'Jane Smith', credentials: 'DC',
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
  it('rebuilds a 2026-12-02c signed copy from the archived call wording', () => {
    const html = signedCopyHtml(record)
    assert.match(html, /Version 2026-12-02c/)
    assert.match(html, /30-minute onboarding call/)
    assert.match(html, /scheduling link in your welcome email/)
    assert.equal(/eight short onboarding videos/i.test(html), false)
    assert.equal(/Version 2026-12-03/.test(html), false)
  })
  it('rebuilds a current signed copy from the onboarding-video wording', () => {
    const html = signedCopyHtml({ ...record, agreementVersion: AGREEMENT_VERSION })
    assert.match(html, /Version 2026-12-16/)
    assert.match(html, /\$99/)
    assert.match(html, /eight short onboarding videos in your portal/)
    assert.equal(/30-minute onboarding call/i.test(html), false)
    assert.equal(/scheduling link in your welcome email/i.test(html), false)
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
