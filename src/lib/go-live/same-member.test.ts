import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  businessDomain,
  invoiceIsRenewalReason,
  isSameMember,
  planExistingMemberStop,
  stopNeedsReview,
  type MemberRow,
} from './same-member.ts'

// Shapes taken from the Dec 9 2026 incident: a live October member, plus two self-signup rows from Oct 27.
const liveListing: MemberRow = {
  id: 'live-oct',
  email: 'info@embodimentchiro.com',
  firstName: 'JBess',
  lastName: 'Ruby Everett',
  city: 'Little Rock',
  state: 'AR',
  userId: 'user-info',
  stripeCustomerId: null,
  phones: ['(501) 900-9780', '+15019009780'],
  verificationStatus: 'verified',
  isApproved: true,
  welcomeOk: true,
}

const signupWithOtherEmail: MemberRow = {
  id: 'signup-drjbess',
  email: 'drjbess@embodimentchiro.com',
  firstName: 'JBess',
  lastName: 'Ruby',
  city: 'Little Rock',
  state: 'AR',
  userId: 'user-drjbess',
  stripeCustomerId: 'cus_member',
  phones: [],
  verificationStatus: 'pending',
  isApproved: false,
  welcomeOk: false,
}

describe('isSameMember', () => {
  it('matches a stray signup row to the live listing by practice domain and first name', () => {
    assert.equal(isSameMember(signupWithOtherEmail, liveListing), true)
  })

  it('matches by surname token and city when the emails share nothing', () => {
    const gmail = { ...signupWithOtherEmail, email: 'jbess123@gmail.com' }
    assert.equal(isSameMember(gmail, liveListing), true)
  })

  it('matches by phone digits whatever the format', () => {
    const phone = { ...signupWithOtherEmail, email: 'x@gmail.com', lastName: 'Smith', city: '', state: '', phones: ['501-900-9780'] }
    assert.equal(isSameMember(phone, liveListing), true)
  })

  it('always matches the same login', () => {
    const other = { ...liveListing, id: 'other', firstName: 'Someone', userId: 'user-drjbess' }
    assert.equal(isSameMember(signupWithOtherEmail, other), true)
  })

  it('does not treat practice partners who share an office email or Stripe customer as one member', () => {
    const kirsten: MemberRow = { id: 'k', email: 'info@apexchiro.com', firstName: 'Kirsten', lastName: 'Spitz', city: 'Bothell', state: 'WA', stripeCustomerId: 'cus_1' }
    const jared: MemberRow = { id: 'j', email: 'info@apexchiro.com', firstName: 'Jared', lastName: 'Spitz', city: 'Bothell', state: 'WA', stripeCustomerId: 'cus_1' }
    assert.equal(isSameMember(kirsten, jared), false)
  })

  it('does not match two different people with the same first name at a free mail provider', () => {
    const a: MemberRow = { id: 'a', email: 'amy1@gmail.com', firstName: 'Amy', lastName: 'Lee', city: 'Austin', state: 'TX' }
    const b: MemberRow = { id: 'b', email: 'amy2@gmail.com', firstName: 'Amy', lastName: 'Park', city: 'Austin', state: 'TX' }
    assert.equal(isSameMember(a, b), false)
  })

  it('never matches a row to itself', () => {
    assert.equal(isSameMember(liveListing, liveListing), false)
  })
})

describe('planExistingMemberStop', () => {
  it('stops go-live on the stray row when the member already has a live listing', () => {
    const plan = planExistingMemberStop({ target: signupWithOtherEmail, others: [liveListing], renewal: true })
    assert.equal(plan.stop, true)
    if (plan.stop) {
      assert.equal(plan.reason, 'existing_member')
      assert.equal(plan.liveDoctorId, 'live-oct')
      assert.match(plan.line, /Nothing was sent/)
    }
  })

  it('stops when the row is already marked as a duplicate', () => {
    const plan = planExistingMemberStop({ target: { ...signupWithOtherEmail, duplicateOf: 'live-oct' }, others: [] })
    assert.equal(plan.stop, true)
    if (plan.stop) assert.equal(plan.reason, 'duplicate_of')
  })

  it('stops a renewal from starting a first go-live even with no twin found', () => {
    const plan = planExistingMemberStop({ target: signupWithOtherEmail, others: [], renewal: true })
    assert.equal(plan.stop, true)
    if (plan.stop) assert.equal(plan.reason, 'renewal')
    assert.equal(stopNeedsReview(plan), false)
  })

  it('still reviews a duplicate row or a live twin, and never a plain renewal', () => {
    const twin = planExistingMemberStop({ target: signupWithOtherEmail, others: [liveListing], renewal: true })
    const duplicate = planExistingMemberStop({
      target: { ...signupWithOtherEmail, duplicateOf: 'live-oct' },
      others: [],
      renewal: true,
    })
    assert.equal(stopNeedsReview(twin), true)
    assert.equal(stopNeedsReview(duplicate), true)
    assert.equal(stopNeedsReview({ stop: false }), false)
  })

  it('lets a brand new member go live', () => {
    const fresh: MemberRow = { id: 'new', email: 'dr@newclinic.com', firstName: 'Pat', lastName: 'Jones', city: 'Boise', state: 'ID', verificationStatus: 'hidden' }
    const stranger: MemberRow = { id: 'old', email: 'hi@otherclinic.com', firstName: 'Sam', lastName: 'Jones', city: 'Boise', state: 'ID', verificationStatus: 'verified', isApproved: true }
    assert.deepEqual(planExistingMemberStop({ target: fresh, others: [stranger] }), { stop: false })
  })

  it('ignores a twin that is neither live nor welcomed', () => {
    const strayOnly = { ...liveListing, id: 'stray', verificationStatus: 'pending', isApproved: false, welcomeOk: false }
    assert.deepEqual(planExistingMemberStop({ target: signupWithOtherEmail, others: [strayOnly] }), { stop: false })
  })
})

describe('helpers', () => {
  it('reads renewal billing reasons', () => {
    assert.equal(invoiceIsRenewalReason('subscription_cycle'), true)
    assert.equal(invoiceIsRenewalReason('subscription_create'), false)
    assert.equal(invoiceIsRenewalReason(null), false)
  })

  it('skips free mail domains', () => {
    assert.equal(businessDomain('drjbess@embodimentchiro.com'), 'embodimentchiro.com')
    assert.equal(businessDomain('someone@gmail.com'), null)
  })
})
