import test from 'node:test'
import assert from 'node:assert/strict'
import { cityPageUrl, cleanUtm, instagramCityLink, instagramPageLink, withUtm } from './utm-links.ts'

test('Instagram DM city link has the documented format', () => {
  assert.equal(
    instagramCityLink('boise-id', 'dm'),
    'https://www.neurochiro.co/chiropractor/boise-id?utm_source=instagram&utm_medium=dm&utm_campaign=city_page&utm_content=boise-id',
  )
})

test('post and story links change only the medium', () => {
  assert.match(instagramCityLink('boise-id', 'post'), /utm_medium=post/)
  assert.match(instagramCityLink('boise-id', 'story', 'weekly_city'), /utm_medium=story&utm_campaign=weekly_city/)
})

test('links always point at www.neurochiro.co', () => {
  assert.ok(instagramPageLink('/directory', 'bio', 'profile_link').startsWith('https://www.neurochiro.co/directory?'))
  assert.throws(() => withUtm('https://neurochirodirectory.com/x', { source: 'a', medium: 'b' }))
  assert.throws(() => withUtm('https://example.com/x', { source: 'a', medium: 'b' }))
})

test('existing utm params are replaced and other params and hash are kept', () => {
  const out = withUtm('/directory?q=boise&utm_source=old#results', { source: 'instagram', medium: 'dm' })
  assert.equal(out, 'https://www.neurochiro.co/directory?q=boise&utm_source=instagram&utm_medium=dm#results')
})

test('values are cleaned', () => {
  assert.equal(cleanUtm('  Dr. Ray & Co!  '), 'dr_ray_co')
  assert.equal(cleanUtm('a'.repeat(100)).length, 60)
})

test('source and medium are required, bad city slugs are rejected', () => {
  assert.throws(() => withUtm('/', { source: '', medium: 'dm' }))
  assert.throws(() => cityPageUrl('boise', { source: 'a', medium: 'b' }))
  assert.throws(() => cityPageUrl('../admin', { source: 'a', medium: 'b' }))
})
