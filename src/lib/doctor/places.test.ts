import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildNextSteps,
  monthProofLine,
  communityMemberCopy,
  desktopClicks,
  doctorGreetingName,
  doctorNavId,
  DOCTOR_TOOL_LINKS,
  mobileClicks,
  NETWORK_TABS,
  REFER_HREF,
  billingGuideCopy,
  profileChecklist,
  usesOwnChrome,
  visibleCommunityCopy,
} from './places.ts'

test('nav keeps today, people, care, network, and practice apart', () => {
  assert.equal(doctorNavId('/doctor'), 'today')
  assert.equal(doctorNavId('/doctor/dashboard'), 'today')
  assert.equal(doctorNavId('/doctor/people'), 'people')
  assert.equal(doctorNavId('/doctor/leads'), 'people')
  assert.equal(doctorNavId('/doctor/care-sets/si-joint'), 'care')
  assert.equal(doctorNavId('/doctor/network/students'), 'network')
  assert.equal(doctorNavId('/doctor/seminars'), 'soon')
  assert.equal(doctorNavId('/doctor/scan-report'), 'soon')
  assert.equal(doctorNavId('/doctor/marketplace'), 'network')
  assert.equal(doctorNavId('/doctor/partners'), 'network')
  assert.equal(doctorNavId('/doctor/events'), 'network')
  assert.equal(doctorNavId('/doctor/lives'), 'soon')
  assert.equal(doctorNavId('/doctor/badges'), 'practice')
  assert.equal(doctorNavId('/doctor/practice'), 'practice')
  assert.equal(doctorNavId('/doctor/kpi'), 'practice')
  assert.equal(doctorNavId('/doctor/care-plan-closer'), 'soon')
  assert.equal(doctorNavId('/doctor/messages'), 'messages')
  assert.equal(doctorNavId('/doctor/coming-soon'), 'soon')
  assert.equal(doctorNavId('/doctor/introductions'), 'people')
  assert.equal(doctorNavId('/doctor/community-interest'), 'network')
  assert.equal(doctorNavId('/doctor/profile'), 'practice')
})

test('new places use their own chrome and older tools stay inside the shell', () => {
  assert.equal(usesOwnChrome('/doctor/profile'), true)
  assert.equal(usesOwnChrome('/doctor/network'), true)
  assert.equal(usesOwnChrome('/doctor/seminars'), false)
  assert.equal(usesOwnChrome('/doctor/tools'), false)
})

test('greeting uses the last name', () => {
  assert.equal(doctorGreetingName('Priya Shah'), 'Dr. Shah')
  assert.equal(doctorGreetingName('Dr. Priya Shah'), 'Dr. Shah')
  assert.equal(doctorGreetingName(''), 'Doctor')
})

test('profile checklist counts six sections and names what is left', () => {
  const open = profileChecklist({
    photoUrl: 'https://neurochiro.co/photo.jpg',
    bio: 'Short.',
    shortIntro: null,
    listingFormat: 'practice',
    coOwnerCount: 2,
    city: 'Austin',
    address: '1 Oak St',
    techniques: 0,
    hours: '',
  })
  assert.equal(open.complete, false)
  assert.equal(open.remaining.includes('bio'), true)
  assert.equal(open.remaining.includes('techniques'), true)
  assert.equal(open.remaining.includes('hours'), true)
  assert.equal(open.steps.find((step) => step.key === 'co_owners')?.done, true)

  const done = profileChecklist({
    photoUrl: 'https://neurochiro.co/photo.jpg',
    bio: 'We help Austin families build a calmer nervous system. Visits are unhurried.',
    shortIntro: null,
    listingFormat: 'lead',
    coOwnerCount: 0,
    city: 'Austin',
    address: null,
    techniques: 1,
    hours: 'Mon–Thu 9–5',
  })
  assert.equal(done.complete, true)
  assert.equal(done.percent, 100)
})

test('desktop sidebar leads with today, people, home plans, network, profile, and help', () => {
  const primary = ['/doctor/dashboard', '/doctor/people', '/doctor/care-sets', '/doctor/network', '/doctor/network/students', '/doctor/network/job-seekers', '/doctor/profile', '/doctor/help']
  const more = [
    '/doctor/messages',
    '/doctor/referral-network',
    '/doctor/notifications',
    '/doctor/visit-requests',
    '/doctor/introductions',
    '/doctor/community-interest',
    '/doctor/students',
    '/doctor/community',
    '/doctor/analytics',
    '/doctor/settings',
    '/doctor/billing',
    '/doctor/care-plan',
    '/doctor/kpi',
    '/doctor/pl-analyzer',
    '/doctor/billing-guide',
  ]
  for (const href of primary) {
    assert.equal(desktopClicks(href), 1, href)
    assert.ok(mobileClicks(href) <= 2, href)
  }
  for (const href of more) {
    assert.equal(desktopClicks(href), 2, href)
    assert.ok(mobileClicks(href) <= 2, href)
  }
  assert.equal(DOCTOR_TOOL_LINKS.find((link) => link.label === 'Profile')?.href, '/doctor/profile')
  assert.equal(desktopClicks('/doctor/match'), 2)
  assert.equal(DOCTOR_TOOL_LINKS.some((link) => link.href === '/doctor/marketplace'), true)
  assert.equal(DOCTOR_TOOL_LINKS.some((link) => link.href === '/doctor/partners'), true)
  assert.equal(DOCTOR_TOOL_LINKS.some((link) => link.href === '/doctor/events'), true)
  assert.equal(DOCTOR_TOOL_LINKS.find((link) => link.label === 'ChiroMatch')?.chipLabel, 'ChiroMatch, coming soon')
  assert.equal(DOCTOR_TOOL_LINKS.find((link) => link.label === 'Community')?.href, '/doctor/coming-soon#community')
  assert.equal(DOCTOR_TOOL_LINKS.some((link) => link.href === '/doctor/lives'), false)
  assert.equal(mobileClicks('/doctor/messages'), 1)
  assert.equal(desktopClicks(REFER_HREF), 1)
  assert.equal(mobileClicks(REFER_HREF), 1)
})

test('network tabs are refer, students, and job seekers with a plain line each', () => {
  assert.deepEqual(NETWORK_TABS.map((tab) => tab.label), ['Refer', 'Students', 'Job seekers'])
  assert.equal(NETWORK_TABS[0].href, REFER_HREF)
  for (const tab of NETWORK_TABS) {
    assert.equal(doctorNavId(tab.href), 'network', tab.href)
    assert.equal(usesOwnChrome(tab.href), true, tab.href)
    assert.ok(tab.detail.length > 20, tab.href)
    assert.equal(/[\u2013\u2014]/.test(tab.detail), false, tab.href)
  }
  assert.equal(NETWORK_TABS.some((tab) => (tab.label as string) === 'Grow'), false)
})

test('this month reads requests and booked', () => {
  assert.equal(monthProofLine(7, 3), 'This month: 7 requests, 3 booked')
  assert.equal(monthProofLine(1, 1), 'This month: 1 request, 1 booked')
})

test('this month adds started care only when there is some', () => {
  assert.equal(monthProofLine(6, 1, 0), 'This month: 6 requests, 1 booked')
  assert.equal(monthProofLine(6, 1, 1), 'This month: 6 requests, 1 booked, 1 started care')
  assert.equal(monthProofLine(1, 0, 2), 'This month: 1 request, 0 booked, 2 started care')
})

test('the next step is the profile until it is finished or skipped', () => {
  const checklist = profileChecklist({
    photoUrl: null,
    bio: null,
    shortIntro: null,
    listingFormat: 'lead',
    coOwnerCount: 0,
    city: null,
    address: null,
    techniques: 0,
    hours: null,
  })
  const first = buildNextSteps({ checklist, skipProfile: false, waiting: 2, referrals: 1, unread: 3 })
  assert.equal(first[0].id, 'people')
  assert.equal(first[1].id, 'profile')
  assert.equal(first[1].skip, true)
  assert.equal(first.length, 4)
  const skipped = buildNextSteps({ checklist, skipProfile: true, waiting: 2, referrals: 0, unread: 0 })
  assert.equal(skipped[0].id, 'people')
  const clear = buildNextSteps({
    checklist: profileChecklist({
      photoUrl: 'x',
      bio: 'One sentence here. Another sentence here.',
      shortIntro: null,
      listingFormat: 'lead',
      coOwnerCount: 0,
      city: 'Austin',
      address: null,
      techniques: 1,
      hours: '9–5',
    }),
    skipProfile: false,
    waiting: 0,
    referrals: 0,
    unread: 0,
  })
  assert.equal(clear[0].id, 'clear')
})

test('billing guide copy says patient and leaves the forms and CPT visit names', () => {
  assert.equal(visibleCommunityCopy('Patients drop their city.'), 'Patients drop their city.')
  assert.equal(visibleCommunityCopy('E/M New Patient Level 2'), 'E/M New Patient Level 2')
  assert.equal(billingGuideCopy('letter', 'The patient presented on Monday.', 'content'), 'The patient presented on Monday.')
  assert.equal(billingGuideCopy('code', 'Do NOT use for new patients.', 'content'), 'Do NOT use for new patients.')
  assert.equal(billingGuideCopy('code', 'CPT 99202 -- Office Visit, New Patient, Level 2', 'content').includes('New Patient'), true)
  assert.equal(billingGuideCopy('script', 'New Patient Verification Call Script', 'title'), 'New Patient Verification Call Script')
})

test('referral errors say patient', () => {
  assert.equal(communityMemberCopy('Patient consent is required.'), 'Patient consent is required.')
  assert.equal(communityMemberCopy("Enter the patient's first name."), "Enter the patient's first name.")
  assert.equal(communityMemberCopy('You already sent this patient to that doctor.'), 'You already sent this patient to that doctor.')
  assert.match(communityMemberCopy('You cannot refer a patient to yourself.'), /patient/)
})
