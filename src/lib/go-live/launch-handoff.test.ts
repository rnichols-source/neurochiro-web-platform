import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { handoffJson, handoffLines, HANDOFF_MARKER, instagramHandleOf, launchHandoffFor } from './launch-handoff.ts'

const ROW = {
  id: 'doc-1', first_name: 'Kent', last_name: 'Replogle', clinic_name: 'Crossroads Chiropractic', city: 'Nashville', state: 'TN', country: 'US',
  email: 'drkent@crossroads4health.com', website_url: 'https://crossroads4health.com', instagram_url: 'https://www.instagram.com/crossroads4health/',
  photo_url: 'https://img.example/k.jpg', banner_url: 'https://img.example/b.jpg', gallery_images: ['a', 'b', 'c'], membership_tier: 'pro',
  co_owners: [{ name: 'Dr. Kent Replogle' }, { name: 'Dr. Jocelyn Redlinski' }],
}

const WELCOME_OK = { step: 'welcome', status: 'ok', reason: 'Welcome email sent. Text sent. Agreement link included. Receipt included. Onboarding videos link only.', detail: { agreementIncluded: true, receiptIncluded: true } }

describe('launch hand-off block', () => {
  it('names the member, the handle, the team and what already went out', () => {
    const handoff = launchHandoffFor(ROW, 'https://neurochiro.co/directory/kent', [WELCOME_OK])
    assert.equal(handoff.marker, HANDOFF_MARKER)
    assert.equal(handoff.instagramHandle, '@crossroads4health')
    assert.deepEqual(handoff.coOwners, ['Dr. Kent Replogle', 'Dr. Jocelyn Redlinski'])
    assert.equal(handoff.galleryCount, 3)
    assert.equal(handoff.welcomeEmail, 'sent')
    assert.equal(handoff.agreementLink, 'included')
    assert.equal(handoff.receipt, 'included')
    assert.equal(handoff.text, 'sent')
    const lines = handoffLines(handoff)
    assert.match(lines[0], /^NEW_MEMBER_LIVE: Dr\. Kent Replogle, Crossroads Chiropractic, Nashville, TN$/)
    assert.doesNotMatch(lines.join('\n'), /[\u2013\u2014]/)
    assert.equal(JSON.parse(handoffJson(handoff)).doctorId, 'doc-1')
  })

  it('does not invent a handle, and marks an earlier welcome as unknown detail', () => {
    const handoff = launchHandoffFor({ ...ROW, instagram_url: '' }, 'https://neurochiro.co/directory/kent', [
      { step: 'welcome', status: 'skipped', reason: 'Welcome email and text were already sent for this doctor.' },
    ])
    assert.equal(handoff.instagramHandle, '')
    assert.equal(handoff.welcomeEmail, 'sent')
    assert.equal(handoff.agreementLink, 'unknown')
    assert.match(handoffLines(handoff).join('\n'), /none, find and confirm one before tagging/)
  })

  it('reads handles only from profile links', () => {
    assert.equal(instagramHandleOf('https://instagram.com/dr.kent'), '@dr.kent')
    assert.equal(instagramHandleOf('https://www.instagram.com/p/abc/'), '')
    assert.equal(instagramHandleOf('https://example.com'), '')
  })
})
