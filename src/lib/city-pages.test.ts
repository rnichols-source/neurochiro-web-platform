import test from 'node:test'
import assert from 'node:assert/strict'
import { cityCenterFromRows, collectCityPages } from './city-pages.ts'

test('collects one entry per city and counts doctors', () => {
  const pages = collectCityPages([
    { city: 'Boise', state: 'ID' },
    { city: ' boise ', state: 'id' },
    { city: 'St. Louis', state: 'MO' },
  ])
  assert.deepEqual(pages, [
    { slug: 'boise-id', city: 'Boise', state: 'ID', doctors: 2 },
    { slug: 'st-louis-mo', city: 'St. Louis', state: 'MO', doctors: 1 },
  ])
})

test('skips rows without a city or a real US state', () => {
  const pages = collectCityPages([
    { city: null, state: 'ID' },
    { city: 'Boise', state: null },
    { city: 'Toronto', state: 'ON' },
    { city: 'Boise', state: 'Idaho' },
    { city: '!!!', state: 'ID' },
  ])
  assert.deepEqual(pages, [])
})

test('city center averages valid coordinates for that city only', () => {
  const center = cityCenterFromRows('boise-id', [
    { city: 'Boise', state: 'ID', latitude: 43.6, longitude: -116.2 },
    { city: 'Boise', state: 'ID', latitude: 43.8, longitude: -116.4 },
    { city: 'Boise', state: 'ID', latitude: 0, longitude: 0 },
    { city: 'Boise', state: 'ID', latitude: null, longitude: null },
    { city: 'Nampa', state: 'ID', latitude: 43.5, longitude: -116.5 },
  ])
  assert.ok(center)
  assert.ok(Math.abs(center.lat - 43.7) < 1e-9)
  assert.ok(Math.abs(center.lng + 116.3) < 1e-9)
})

test('city center is null when nothing matches', () => {
  assert.equal(cityCenterFromRows('boise-id', [{ city: 'Nampa', state: 'ID', latitude: 1, longitude: 1 }]), null)
})
