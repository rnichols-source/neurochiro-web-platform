import assert from 'node:assert/strict'
import test from 'node:test'
import {
  partnerDeliverableLabel,
  partnerEventKindLabel,
  partnerPlanLabel,
  slugifyPartnerName,
  splitEvents,
  trackingUrl,
  type PartnerEventView,
} from './member-flow.ts'
import { monthlyDoctorEmailHtml, monthlyEmailSendGuard } from './monthly-email.ts'
import { PREVIEW_EMAIL, PREVIEW_EVENTS } from './preview-data.ts'

test('event and plan labels stay plain', () => {
  assert.equal(partnerEventKindLabel('demo'), 'Live demo')
  assert.equal(partnerEventKindLabel('weekly_adjustment'), 'The Weekly Adjustment')
  assert.equal(partnerDeliverableLabel('email_feature'), 'Monthly email feature')
  assert.equal(partnerPlanLabel('annual', 'active'), 'Annual · active')
  assert.equal(partnerPlanLabel('monthly', 'trial'), 'Monthly · 6-month minimum')
  assert.equal(partnerDeliverableLabel('lecture'), 'Live lecture or co-branded training')
  assert.equal(trackingUrl('summit-supplements'), 'https://www.neurochiro.co/go/partner/summit-supplements')
  assert.equal(slugifyPartnerName('Summit Supplements'), 'summit-supplements')
})

test('upcoming events and replays split without inventing rows', () => {
  const split = splitEvents(PREVIEW_EVENTS, new Date('2027-01-01T00:00:00.000Z'))
  assert.equal(split.upcoming.length, 2)
  assert.equal(split.replays.length, 1)
  const empty = splitEvents([] as PartnerEventView[])
  assert.deepEqual(empty, { upcoming: [], replays: [] })
})

test('monthly email includes a partner block and keeps member sends locked', () => {
  const html = monthlyDoctorEmailHtml(PREVIEW_EMAIL)
  assert.match(html, /This month's partner/)
  assert.match(html, /Summit Supplements/)
  assert.match(html, /From the community/)
  assert.match(html, /Coming up/)
  assert.match(html, /Watch the replay/)
  assert.match(html, /Member spotlight/)
  assert.match(html, /Seminars/)
  assert.doesNotMatch(html, /[\u2013\u2014]/)
  assert.doesNotMatch(html, /patients/i)
  assert.equal(monthlyEmailSendGuard().allowed, false)
})
