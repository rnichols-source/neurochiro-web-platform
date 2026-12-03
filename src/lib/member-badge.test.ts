import test from 'node:test'
import assert from 'node:assert/strict'
import { badgeHtml, badgeImageUrl, badgeLinkUrl, badgeTextHtml, isBadgeSlug } from './member-badge.ts'

test('badge link goes to the member profile with UTM tags', () => {
  assert.equal(
    badgeLinkUrl('dr-jane-smith'),
    'https://www.neurochiro.co/directory/dr-jane-smith?utm_source=member_site&utm_medium=badge&utm_campaign=dr-jane-smith',
  )
  assert.match(badgeLinkUrl('dr-jane-smith', 'text_link'), /utm_medium=text_link/)
})

test('badge image is hosted on neurochiro.co', () => {
  assert.equal(badgeImageUrl('light'), 'https://www.neurochiro.co/badges/find-me-on-neurochiro-light.png')
  assert.equal(badgeImageUrl('dark'), 'https://www.neurochiro.co/badges/find-me-on-neurochiro-dark.png')
})

test('html snippet escapes the name and never mentions the old domain', () => {
  const html = badgeHtml('dr-jane-smith', 'dark', 'Smith "Family" <Chiro> & Wellness')
  assert.match(html, /alt="Find Smith &quot;Family&quot; &lt;Chiro&gt; &amp; Wellness on NeuroChiro"/)
  assert.match(html, /utm_campaign=dr-jane-smith"/)
  assert.doesNotMatch(html, /neurochirodirectory|alignlife|[\u2013\u2014]/i)
  assert.doesNotMatch(html, /<Chiro>/)
})

test('slug check and errors', () => {
  assert.equal(isBadgeSlug('dr-jane-smith'), true)
  assert.equal(isBadgeSlug(null), false)
  assert.equal(isBadgeSlug('Bad Slug'), false)
  assert.throws(() => badgeLinkUrl('../x'))
  assert.match(badgeTextHtml('a-b'), />Find me on NeuroChiro<\/a>$/)
})
