import test from 'node:test'
import assert from 'node:assert/strict'
import { cityDataFaqs, cityIntroParagraphs, plural, summarizeCityDoctors, type CityDoctorFact } from './city-copy.ts'

const doctors: CityDoctorFact[] = [
  { name: 'Dr. Ann Lee', city: 'Boise', state: 'ID', distance_miles: 2.4, accepting_new_patients: true, offers_telehealth: true, specialties: ['Pediatric', 'Upper Cervical', 'Nervous System Focused'] },
  { name: 'Dr. Bo Kim', city: 'Meridian', state: 'ID', distance_miles: 11.6, accepting_new_patients: true, accepts_walkins: true, specialties: ['Pediatric'] },
  { name: 'Dr. Cy Ray', city: 'Nampa', state: 'ID', distance_miles: 22, accepting_new_patients: false, specialties: [] },
]

test('summary counts come only from the rows given', () => {
  const facts = summarizeCityDoctors('Boise', 'ID', 'Idaho', doctors)
  assert.equal(facts.total, 3)
  assert.equal(facts.inCity, 1)
  assert.equal(facts.within15, 2)
  assert.equal(facts.accepting, 2)
  assert.equal(facts.telehealth, 1)
  assert.equal(facts.walkins, 1)
  assert.deepEqual(facts.nearest, { name: 'Dr. Ann Lee', miles: 2 })
})

test('focus areas are counted, skip the generic label, and cap at four', () => {
  const facts = summarizeCityDoctors('Boise', 'ID', 'Idaho', doctors)
  assert.deepEqual(facts.focus, [
    { label: 'Pediatric', count: 2 },
    { label: 'Upper Cervical', count: 1 },
  ])
})

test('intro leaves out clauses that have no data', () => {
  const facts = summarizeCityDoctors('Boise', 'ID', 'Idaho', [{ name: 'Dr. Ann Lee', city: 'Boise', state: 'ID', distance_miles: 3 }])
  const text = cityIntroParagraphs(facts).join(' ')
  assert.match(text, /1 nervous system chiropractor on NeuroChiro serves patients within 30 miles of Boise, Idaho/)
  assert.doesNotMatch(text, /telehealth|walk-ins|accepting|Focus areas|within 15/)
})

test('intro and faqs use patients and make no cure claims', () => {
  const facts = summarizeCityDoctors('Boise', 'ID', 'Idaho', doctors)
  const text = [...cityIntroParagraphs(facts, [{ city: 'Meridian', state: 'ID', slug: 'meridian-id' }]), ...cityDataFaqs(facts).map((f) => `${f.q} ${f.a}`)].join(' ')
  assert.match(text, /patients/)
  assert.doesNotMatch(text, /\bcure|\bheal\b|\bhealing\b|\btreats? |\bclients\b|[\u2013\u2014]/i)
})

test('no doctors nearby gives an honest nearest answer and no intro', () => {
  const facts = summarizeCityDoctors('Bend', 'OR', 'Oregon', [])
  assert.deepEqual(cityIntroParagraphs(facts), [])
  assert.deepEqual(cityDataFaqs(facts), [])
  const far = { ...facts, nearest: { name: 'Dr. Far Away', miles: 140 } }
  assert.match(cityDataFaqs(far)[0].a, /Not yet within 30 miles.*Dr\. Far Away.*140 miles/)
})

test('plural helper', () => {
  assert.equal(plural(1, 'doctor'), 'doctor')
  assert.equal(plural(2, 'doctor'), 'doctors')
  assert.equal(plural(1, 'is', 'are'), 'is')
})
