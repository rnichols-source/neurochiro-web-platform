import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildImpactReport, monthRange, monthStartEt, nextMonth, previousMonthOf, renderImpactBody, renderImpactText, reportMonthFor, reportSubject } from './impact.ts'

const scan = (slideKey: string, visitorHash: string, day: number) => ({ slideKey, visitorHash, scannedAt: `2027-01-${String(day).padStart(2, '0')}T15:00:00Z`, isBot: false })

test('month math', () => {
  assert.equal(nextMonth('2027-12'), '2028-01')
  assert.equal(previousMonthOf('2027-01'), '2026-12')
  assert.equal(monthStartEt('2027-01'), '2027-01-01T05:00:00.000Z')
  assert.equal(monthStartEt('2027-07'), '2027-07-01T04:00:00.000Z')
  assert.deepEqual(monthRange('2027-01'), { fromIso: '2027-01-01T05:00:00.000Z', toIso: '2027-02-01T05:00:00.000Z' })
})

test('the report on Feb 2 covers January', () => {
  assert.equal(reportMonthFor(new Date('2027-02-02T14:00:00Z')), '2027-01')
  assert.equal(reportMonthFor(new Date('2027-01-02T14:00:00Z')), '2026-12')
})

const report = buildImpactReport({
  month: '2027-01',
  practiceName: 'Sample Family <Chiropractic>',
  contactName: 'Dr. Jane Doe',
  scans: [scan('welcome', 'a', 3), scan('welcome', 'b', 3), scan('closing', 'c', 4)],
  leadsBySlide: { closing: 1 },
  leadsTotal: 1,
  previousScans: 1,
})

test('report totals and first name', () => {
  assert.equal(report.scans, 3)
  assert.equal(report.leads, 1)
  assert.equal(report.firstName, 'Dr. Doe')
  assert.equal(report.bySlide[0].slideKey, 'welcome')
})

test('email body is escaped, has no sign-off and no dashes', () => {
  const html = renderImpactBody(report, { dashboardUrl: 'https://neurochiro.co/doctor/tv', requestUrl: null })
  assert.ok(html.includes('Sample Family &lt;Chiropractic&gt;'))
  assert.ok(html.includes('Up 2 from December'))
  assert.ok(html.includes('https://neurochiro.co/doctor/tv'))
  assert.ok(!/[\u2013\u2014]/.test(html))
  assert.ok(!/neurochirodirectory/i.test(html))
  assert.ok(!/(best|regards|sincerely|thanks)[,!]/i.test(html))
  assert.equal(reportSubject(report), 'Your NeuroChiro TV report for January')
  assert.ok(renderImpactText(report).includes('QR scans: 3'))
})

test('a quiet month says so kindly', () => {
  const quiet = buildImpactReport({ month: '2027-01', practiceName: '', contactName: null, scans: [], leadsBySlide: {}, leadsTotal: 0, previousScans: null })
  const html = renderImpactBody(quiet, { dashboardUrl: 'https://neurochiro.co/doctor/tv', requestUrl: null })
  assert.ok(html.includes('No scans were recorded this month'))
  assert.equal(quiet.firstName, 'Doctor')
})
