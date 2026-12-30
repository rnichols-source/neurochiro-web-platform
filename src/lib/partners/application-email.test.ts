import assert from 'node:assert/strict'
import test from 'node:test'
import { applicantEmail, applicationNoticeEmail } from './application-email.ts'

const sample = {
  companyName: 'Summit <script>',
  contactName: 'Dana',
  email: 'dana@example.com',
  website: 'https://example.com',
  category: 'supplements',
  country: 'US',
  description: 'Office formulas',
}

test('partner application emails use the 3-tier plans and escape html', () => {
  const applicant = applicantEmail(sample)
  const notice = applicationNoticeEmail(sample)
  assert.match(applicant.html, /\$250 a month/)
  assert.match(applicant.html, /\$750 a month/)
  assert.match(applicant.html, /\$20,000 a year/)
  assert.match(applicant.html, /calendly.com\/drray-neurochirodirectory\/neurochiro-partnership-call/)
  assert.doesNotMatch(applicant.html + notice.html, /Founding Partner|Ally|\$1,490|\$500 a month|\$5,000 a year/)
  assert.doesNotMatch(applicant.html + notice.html, /<script>/)
  assert.doesNotMatch(applicant.html + notice.html, /[\u2013\u2014]/)
  assert.match(notice.subject, /Summit/)
})
