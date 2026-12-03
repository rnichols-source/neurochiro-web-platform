import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isPaidListing, pickPaidListingToClaim, roleMayClaimListing, type ClaimableListing } from './paid-listing-claim.ts'

const paid = (over: Partial<ClaimableListing> = {}): ClaimableListing => ({
  id: 'd1',
  email: 'reception@kaurichiropractic.com',
  user_id: null,
  membership_tier: 'pro',
  paid_at: '2026-10-01T00:00:00Z',
  stripe_subscription_id: 'sub_1',
  duplicate_of: null,
  is_test: false,
  ...over,
})

describe('paid listing claim on Google sign-in', () => {
  it('claims the one paid unlinked listing with the same email, ignoring case and spaces', () => {
    assert.equal(pickPaidListingToClaim([paid()], ' Reception@KauriChiropractic.com '), 'd1')
  })

  it('does not claim a listing that already has a login', () => {
    assert.equal(pickPaidListingToClaim([paid({ user_id: 'u9' })], 'reception@kaurichiropractic.com'), null)
  })

  it('does not claim free, unpaid, test or duplicate listings', () => {
    assert.equal(pickPaidListingToClaim([paid({ membership_tier: 'free' })], 'reception@kaurichiropractic.com'), null)
    assert.equal(pickPaidListingToClaim([paid({ paid_at: null, stripe_subscription_id: null })], 'reception@kaurichiropractic.com'), null)
    assert.equal(pickPaidListingToClaim([paid({ is_test: true })], 'reception@kaurichiropractic.com'), null)
    assert.equal(pickPaidListingToClaim([paid({ duplicate_of: 'd0' })], 'reception@kaurichiropractic.com'), null)
  })

  it('leaves two paid listings with one email for a person to sort out', () => {
    assert.equal(pickPaidListingToClaim([paid(), paid({ id: 'd2' })], 'reception@kaurichiropractic.com'), null)
  })

  it('does not match a different email at the same practice', () => {
    assert.equal(pickPaidListingToClaim([paid({ email: 'info@atlasinjurytohealth.com' })], 'michael@atlasinjurytohealth.com'), null)
  })

  it('only upgrades patient or missing roles', () => {
    assert.equal(roleMayClaimListing('patient'), true)
    assert.equal(roleMayClaimListing(null), true)
    assert.equal(roleMayClaimListing('student'), false)
    assert.equal(roleMayClaimListing('vendor'), false)
    assert.equal(roleMayClaimListing('office_staff'), false)
    assert.equal(roleMayClaimListing('founder'), false)
    assert.equal(roleMayClaimListing('doctor'), false)
  })

  it('treats a subscription without paid_at as paid', () => {
    assert.equal(isPaidListing(paid({ paid_at: null })), true)
  })
})
