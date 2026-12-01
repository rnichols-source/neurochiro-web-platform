import assert from 'node:assert/strict'
import test from 'node:test'
import { validatePatientFile, validateRows, parseCsv, normalizeMobile, parseConsentDate, TEMPLATE_CSV } from './csv.ts'
import { nextInviteStep, shouldPurgeUnclaimed, mayManagePatientImport, maySignAgreement, insideTextWindow, MAX_INVITES } from './policy.ts'
import { agreementFingerprint, suppressionKey } from './hashing.ts'
import { validateSignature, validateChecklist, needsAcceptance, AGREEMENT_VERSION, resolveAgreementBlocks, agreementPlainText } from './agreement.ts'

const NOW = new Date('2026-12-01T15:00:00Z')

test('template file passes', () => {
  const r = validatePatientFile(TEMPLATE_CSV, NOW)
  assert.equal(r.ok, true)
  if (r.ok) {
    assert.equal(r.rows.length, 2)
    assert.equal(r.rows[0].mobile_phone, '+18645550100')
  }
})

test('extra column rejects the whole file', () => {
  const r = validatePatientFile('first_name,last_name,email,dob\nA,B,a@b.co,1990-01-01\n', NOW)
  assert.equal(r.ok, false)
  if (!r.ok) assert.match(r.error, /dob/)
})

test('missing required column rejects', () => {
  const r = validatePatientFile('first_name,email\nA,a@b.co\n', NOW)
  assert.equal(r.ok, false)
})

test('quoted fields and headers with spaces', () => {
  const rows = parseCsv('"First Name",Last_Name,Email\r\n"Ann, Jr",Lee,"ann@x.io"\r\n')
  assert.deepEqual(rows[1], ['Ann, Jr', 'Lee', 'ann@x.io'])
  const r = validatePatientFile('"First Name",Last Name,Email\n"Ann",Lee,ANN@X.IO\n', NOW)
  assert.equal(r.ok, true)
  if (r.ok) assert.equal(r.rows[0].email, 'ann@x.io')
})

test('duplicates and row problems are counted, not fatal', () => {
  const r = validatePatientFile('first_name,last_name,email,sms_consent,mobile_phone,sms_consent_date\nA,B,a@b.co,,,\nA,B,A@b.co,,,\nC,D,bad,,,\nE,F,e@f.co,yes,,\nG,H,g@h.co,yes,8645550199,\nI,J,i@j.co,yes,8645550199,2030-01-01\nK,L,k@l.co,yes,8645550199,11/2/2026\n', NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.rows.length, 2)
  assert.equal(r.duplicates, 1)
  assert.equal(r.problems.length, 4)
  assert.equal(r.rows[1].sms_consent_date, '2026-11-02')
})

test('server re-validation rejects unexpected keys', () => {
  const r = validateRows([{ first_name: 'A', last_name: 'B', email: 'a@b.co', diagnosis: 'x' }], NOW)
  assert.equal(r.ok, true)
  if (r.ok) { assert.equal(r.rows.length, 0); assert.equal(r.problems.length, 1) }
})

test('row cap', () => {
  const body = Array.from({ length: 501 }, (_, i) => `A,B,a${i}@b.co`).join('\n')
  const r = validatePatientFile(`first_name,last_name,email\n${body}\n`, NOW)
  assert.equal(r.ok, false)
})

test('phone and date normalization', () => {
  assert.equal(normalizeMobile('(864) 555-0199'), '+18645550199')
  assert.equal(normalizeMobile('1-864-555-0199'), '+18645550199')
  assert.equal(normalizeMobile('555-0199'), null)
  assert.equal(parseConsentDate('2026-02-30', NOW), null)
})

test('invite schedule: invite, reminder at 7 and 21 days, then stop', () => {
  const base = { status: 'invited' as const, created_at: '2026-11-01T00:00:00Z', first_invited_at: '2026-11-01T00:00:00Z' }
  assert.equal(nextInviteStep({ ...base, status: 'pending', invites_sent: 0, first_invited_at: null }, NOW), 'invite')
  assert.equal(nextInviteStep({ ...base, invites_sent: 1, first_invited_at: '2026-11-28T00:00:00Z' }, NOW), null)
  assert.equal(nextInviteStep({ ...base, invites_sent: 1 }, NOW), 'reminder_1')
  assert.equal(nextInviteStep({ ...base, invites_sent: 2 }, NOW), 'reminder_2')
  assert.equal(nextInviteStep({ ...base, invites_sent: MAX_INVITES }, NOW), null)
  assert.equal(nextInviteStep({ ...base, status: 'opted_out', invites_sent: 1 }, NOW), null)
  assert.equal(MAX_INVITES, 3)
})

test('purge unclaimed after 90 days, never activated ones', () => {
  const rec = { status: 'invited' as const, invites_sent: 3, created_at: '2026-08-01T00:00:00Z', first_invited_at: '2026-09-01T00:00:00Z' }
  assert.equal(shouldPurgeUnclaimed(rec, NOW), true)
  assert.equal(shouldPurgeUnclaimed({ ...rec, first_invited_at: '2026-09-03T00:00:00Z' }, NOW), false)
  assert.equal(shouldPurgeUnclaimed({ ...rec, status: 'activated' }, NOW), false)
})

test('owner only until team roles ship', () => {
  assert.equal(mayManagePatientImport({ staff: false }), true)
  assert.equal(mayManagePatientImport({ staff: true, permissions: ['patient_import'] }), false)
  assert.equal(maySignAgreement({ staff: true }), false)
  assert.equal(mayManagePatientImport(null), false)
})

test('suppression key ignores case and phone formatting', () => {
  assert.equal(suppressionKey('email', 'A@B.co '), suppressionKey('email', 'a@b.co'))
  assert.equal(suppressionKey('phone', '+1 (864) 555-0199'), suppressionKey('phone', '18645550199'))
})

test('text window uses local time', () => {
  assert.equal(insideTextWindow(new Date('2026-12-01T12:30:00Z'), 'America/New_York'), false)
  assert.equal(insideTextWindow(new Date('2026-12-01T15:00:00Z'), 'America/New_York'), true)
})

test('signature validation', () => {
  const good = { practiceLegalName: 'Peak Chiro LLC', signerName: 'Ann Lee', signerTitle: 'Owner', coveredEntity: 'unsure', confirmations: { responsible: true, baa: true, liability: true, authorized: true } }
  assert.equal(validateSignature(good).ok, true)
  assert.equal(validateSignature({ ...good, confirmations: { ...good.confirmations, baa: false } }).ok, false)
  assert.equal(validateSignature({ ...good, signerName: 'Ann' }).ok, false)
  assert.equal(validateSignature({ ...good, coveredEntity: 'maybe' }).ok, false)
  assert.equal(validateChecklist({ own_patients: true, right_to_share: true, no_opt_outs: true, sms_consent: true }).ok, false)
  assert.equal(validateChecklist({ own_patients: true, right_to_share: true, no_opt_outs: true, sms_consent: true, only_template: true }).ok, true)
})

test('agreement fingerprint is stable and changes with the address', () => {
  const a = agreementFingerprint('PO Box 1, Greer, SC 29650')
  assert.equal(a.hash, agreementFingerprint('PO Box 1, Greer, SC 29650').hash)
  assert.notEqual(a.hash, agreementFingerprint('PO Box 2, Greer, SC 29650').hash)
  assert.match(a.hash, /^[0-9a-f]{64}$/)
  assert.equal(needsAcceptance(AGREEMENT_VERSION), false)
  assert.equal(needsAcceptance('pmda-v0'), true)
})

test('agreement text has no long dashes and names the entity', () => {
  const text = agreementPlainText(resolveAgreementBlocks(null))
  assert.equal(/[\u2013\u2014]/.test(text), false)
  assert.match(text, /Aligned Ventures, LLC/)
  assert.match(text, /South Carolina/)
  assert.equal(/\[Attorney/.test(text), false)
})

import { inviteEmail, inviteText, validatePatientConsent } from './messages.ts'

test('invite email has unsubscribe, postal address, no long dashes, says patients', () => {
  const m = inviteEmail({ step: 'reminder_2', firstName: 'Ann', clinicName: 'Peak <Chiro>', acceptUrl: 'https://x/a', declineUrl: 'https://x/d', unsubscribeUrl: 'https://x/u', postalAddress: 'PO Box 1, Greer, SC' })
  assert.match(m.subject, /^Reminder:/)
  assert.match(m.text, /Stop these emails: https:\/\/x\/u/)
  assert.match(m.text, /PO Box 1/)
  assert.match(m.text, /last reminder/)
  assert.match(m.html, /Peak &lt;Chiro&gt;/)
  assert.match(m.text, /patients/)
  assert.equal(/community member/i.test(m.text), false)
  assert.equal(/[\u2013\u2014]/.test(m.text + m.html), false)
  const t = inviteText({ clinicName: 'Peak', acceptUrl: 'https://x/a' })
  assert.match(t, /STOP/)
  assert.match(t, /HELP/)
})

test('patient consent needs all three boxes', () => {
  assert.equal(validatePatientConsent({ adult: true, account: true }), false)
  assert.equal(validatePatientConsent({ adult: true, account: true, link_office: true }), true)
})
