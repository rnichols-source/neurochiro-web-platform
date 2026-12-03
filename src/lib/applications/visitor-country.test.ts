import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyHrefForCountry,
  countryNameForSentence,
  countryPagePath,
  geoCountryFromHeaders,
  hasLocalPrice,
  initialApplicationCountry,
  nextSignupCountry,
  normalizeApplicationCountry,
  splitPlanLabel,
  visitorCountryFromHeaders,
} from './visitor-country.ts'
import { currencyForCountry, knownPlanLabel, priceEnvName } from './prices.ts'

const headersOf = (map: Record<string, string>) => ({
  get: (name: string) => map[name.toLowerCase()] ?? null,
})
const geo = (country?: string) => headersOf(country === undefined ? {} : { 'x-vercel-ip-country': country })

test('header to country: GB, AU, CA, US, missing, junk', () => {
  assert.equal(geoCountryFromHeaders(geo('GB')), 'GB')
  assert.equal(geoCountryFromHeaders(geo('gb')), 'GB')
  assert.equal(geoCountryFromHeaders(geo('UK')), 'GB')
  assert.equal(geoCountryFromHeaders(geo('AU')), 'AU')
  assert.equal(geoCountryFromHeaders(geo('CA')), 'CA')
  assert.equal(geoCountryFromHeaders(geo('US')), null)
  assert.equal(geoCountryFromHeaders(geo()), null)
  assert.equal(geoCountryFromHeaders(geo('')), null)
  assert.equal(geoCountryFromHeaders(geo('ZZZ??')), null)
  assert.equal(geoCountryFromHeaders(geo('BR')), null)
})

test('initial application country falls back to US', () => {
  const run = (country?: string, queryCountry?: string) =>
    initialApplicationCountry({ headers: geo(country), queryCountry, production: true })
  assert.equal(run('GB'), 'GB')
  assert.equal(run('AU'), 'AU')
  assert.equal(run('CA'), 'CA')
  assert.equal(run('US'), 'US')
  assert.equal(run(), 'US')
  assert.equal(run('junk'), 'US')
})

test('?country param overrides geo', () => {
  const run = (country: string | undefined, query: string | undefined, production = true) =>
    initialApplicationCountry({ headers: geo(country), queryCountry: query, production })
  assert.equal(run('US', 'AU'), 'AU')
  assert.equal(run('US', 'au'), 'AU')
  assert.equal(run('US', 'UK'), 'GB')
  assert.equal(run('GB', 'US'), 'US')
  assert.equal(run('GB', 'nonsense'), 'GB')
  assert.equal(run('GB', 'AU', false), 'AU')
})

test('x-test-country works outside production only', () => {
  const headers = headersOf({ 'x-test-country': 'AU' })
  assert.equal(initialApplicationCountry({ headers, production: false }), 'AU')
  assert.equal(initialApplicationCountry({ headers, production: true }), 'US')
  assert.equal(visitorCountryFromHeaders(headers, false), 'AU')
  assert.equal(visitorCountryFromHeaders(headers, true), null)
  assert.equal(visitorCountryFromHeaders(geo('CA'), true), 'CA')
  assert.equal(visitorCountryFromHeaders(geo('US'), true), null)
})

test('phone detection never overrides a manual country choice', () => {
  assert.equal(nextSignupCountry({ current: 'AU', touched: true, phone: '+44 7700 900123' }), 'AU')
  assert.equal(nextSignupCountry({ current: 'GB', touched: true, phone: '+61 412 345 678' }), 'GB')
  assert.equal(nextSignupCountry({ current: 'US', touched: true, email: 'a@clinic.ca' }), 'US')
})

test('untouched country follows a recognizable phone, and ignores nothing-yet input', () => {
  assert.equal(nextSignupCountry({ current: 'GB', touched: false, phone: '' }), 'GB')
  assert.equal(nextSignupCountry({ current: 'GB', touched: false, phone: '+', email: 'a@b.com' }), 'GB')
  assert.equal(nextSignupCountry({ current: 'GB', touched: false, phone: '+44 7700 900123' }), 'GB')
  assert.equal(nextSignupCountry({ current: 'US', touched: false, phone: '+61 412 345 678' }), 'AU')
  assert.equal(nextSignupCountry({ current: 'GB', touched: false, phone: '(212) 555 0100' }), 'US')
  assert.equal(nextSignupCountry({ current: 'US', touched: false, email: 'dr@clinic.ca' }), 'CA')
})

test('price label for GB, AU, CA, NZ, EU, AE and US', () => {
  const label = (country: string) => knownPlanLabel(currencyForCountry(country), 'monthly')
  const annual = (country: string) => knownPlanLabel(currencyForCountry(country), 'annual')
  assert.equal(label('GB'), '£79 per month')
  assert.equal(annual('GB'), '£790 per year')
  assert.equal(label('AU'), 'A$129 per month')
  assert.equal(annual('AU'), 'A$1,290 per year')
  assert.equal(label('CA'), 'CA$139 per month')
  assert.equal(annual('CA'), 'CA$1,390 per year')
  assert.equal(label('NZ'), 'Monthly (NZD)')
  assert.equal(label('DE'), 'Monthly (EUR)')
  assert.equal(label('AE'), 'Monthly (AED)')
  assert.match(label('US'), /^\$\d+ per month$/)
  assert.match(annual('US'), /^\$[\d,]+ per year$/)
})

test('only countries with a printed local price are auto-selected', () => {
  for (const code of ['GB', 'AU', 'CA']) assert.equal(hasLocalPrice(code), true)
  for (const code of ['US', 'NZ', 'DE', 'AE', 'IE', 'OTHER', 'ZZ']) assert.equal(hasLocalPrice(code), false)
  assert.equal(geoCountryFromHeaders(geo('NZ')), null)
  assert.equal(geoCountryFromHeaders(geo('DE')), null)
})

test('checkout price env matches the currency shown', () => {
  assert.equal(priceEnvName(currencyForCountry('GB'), 'monthly'), 'STRIPE_DOCTOR_PRICE_GBP_MONTHLY')
  assert.equal(priceEnvName(currencyForCountry('AU'), 'annual'), 'STRIPE_DOCTOR_PRICE_AUD_ANNUAL')
  assert.equal(priceEnvName(currencyForCountry('CA'), 'monthly'), 'STRIPE_DOCTOR_PRICE_CAD_MONTHLY')
  assert.equal(priceEnvName(currencyForCountry('US'), 'monthly'), 'STRIPE_DOCTOR_PRICE_USD_MONTHLY')
})

test('links and labels', () => {
  assert.equal(countryPagePath('GB'), '/uk')
  assert.equal(countryPagePath('UK'), '/uk')
  assert.equal(countryPagePath('AU'), '/au')
  assert.equal(countryPagePath('CA'), '/ca')
  assert.equal(countryPagePath('US'), null)
  assert.equal(applyHrefForCountry('GB'), '/get-started?country=GB')
  assert.equal(applyHrefForCountry('au'), '/get-started?country=AU')
  assert.equal(applyHrefForCountry('zz'), '/get-started')
  assert.equal(countryNameForSentence('GB'), 'the United Kingdom')
  assert.equal(countryNameForSentence('AU'), 'Australia')
  assert.equal(normalizeApplicationCountry('uk'), 'GB')
  assert.equal(normalizeApplicationCountry('xx'), null)
  assert.deepEqual(splitPlanLabel('£79 per month'), { amount: '£79', unit: 'mo' })
  assert.deepEqual(splitPlanLabel('A$1,290 per year'), { amount: 'A$1,290', unit: 'yr' })
  assert.equal(splitPlanLabel('Monthly (NZD)'), null)
})
