import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applicationPriceLine,
  applyHrefForCountry,
  changeCountryLabel,
  countryNameForSentence,
  countryPagePath,
  currencyName,
  detectedCountryFromHeaders,
  geoCountryFromHeaders,
  hasLocalPrice,
  initialApplicationCountry,
  nextSignupCountry,
  normalizeApplicationCountry,
  priceModeForCountry,
  pricingViewForCountry,
  splitPlanLabel,
  visitorCountryForCopy,
  visitorCountryFromHeaders,
} from './visitor-country.ts'
import { currencyForCountry, knownPlanLabel, localPlanLabel, priceEnvName } from './prices.ts'
import { COUNTRY_PAGES } from '../country-pages.ts'

const headersOf = (map: Record<string, string>) => ({
  get: (name: string) => map[name.toLowerCase()] ?? null,
})
const geo = (country?: string) => headersOf(country === undefined ? {} : { 'x-vercel-ip-country': country })
const EXTRA = 'Each additional office is $99/month or $990/year.'

test('header to country: GB, AU, CA, NZ, EU, AE, US, missing, junk', () => {
  for (const code of ['GB', 'AU', 'CA', 'NZ', 'AE', 'IE', 'DE', 'FR', 'NL', 'ES', 'IT']) {
    assert.equal(geoCountryFromHeaders(geo(code)), code, code)
  }
  assert.equal(geoCountryFromHeaders(geo('gb')), 'GB')
  assert.equal(geoCountryFromHeaders(geo('UK')), 'GB')
  assert.equal(geoCountryFromHeaders(geo('US')), null)
  assert.equal(geoCountryFromHeaders(geo()), null)
  assert.equal(geoCountryFromHeaders(geo('')), null)
  assert.equal(geoCountryFromHeaders(geo('ZZZ??')), null)
  assert.equal(geoCountryFromHeaders(geo('BR')), null)
  assert.equal(geoCountryFromHeaders(geo('IN')), null)
  // European countries that are not in the application list stay on USD until the list grows.
  assert.equal(geoCountryFromHeaders(geo('BE')), null)
})

test('detected country keeps every valid ISO code for wording', () => {
  assert.equal(detectedCountryFromHeaders(geo('BR')), 'BR')
  assert.equal(detectedCountryFromHeaders(geo('US')), 'US')
  assert.equal(detectedCountryFromHeaders(geo('uk')), 'GB')
  assert.equal(detectedCountryFromHeaders(geo('ZZZ??')), null)
  assert.equal(detectedCountryFromHeaders(geo()), null)
})

test('initial application country falls back to US', () => {
  const run = (country?: string, queryCountry?: string) =>
    initialApplicationCountry({ headers: geo(country), queryCountry, production: true })
  for (const code of ['GB', 'AU', 'CA', 'NZ', 'DE', 'AE']) assert.equal(run(code), code)
  assert.equal(run('US'), 'US')
  assert.equal(run(), 'US')
  assert.equal(run('junk'), 'US')
  assert.equal(run('BR'), 'US')
})

test('?country param overrides geo', () => {
  const run = (country: string | undefined, query: string | undefined, production = true) =>
    initialApplicationCountry({ headers: geo(country), queryCountry: query, production })
  assert.equal(run('US', 'AU'), 'AU')
  assert.equal(run('US', 'au'), 'AU')
  assert.equal(run('US', 'UK'), 'GB')
  assert.equal(run('US', 'NZ'), 'NZ')
  assert.equal(run('US', 'DE'), 'DE')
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
  assert.equal(visitorCountryFromHeaders(geo('US'), true), 'US')
  assert.equal(visitorCountryFromHeaders(geo('BR'), true), 'BR')
  assert.equal(visitorCountryForCopy({ headers: geo('BR'), production: true }), 'BR')
  assert.equal(visitorCountryForCopy({ headers: geo('BR'), queryCountry: 'gb', production: true }), 'GB')
  assert.equal(visitorCountryForCopy({ headers, production: false }), 'AU')
  assert.equal(visitorCountryForCopy({ headers, production: true }), null)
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

test('exact labels per currency, from the live Stripe prices', () => {
  const label = (country: string) => knownPlanLabel(currencyForCountry(country), 'monthly')
  const annual = (country: string) => knownPlanLabel(currencyForCountry(country), 'annual')
  assert.equal(label('GB'), '£79 per month')
  assert.equal(annual('GB'), '£790 per year')
  assert.equal(label('AU'), 'A$129 per month')
  assert.equal(annual('AU'), 'A$1,290 per year')
  assert.equal(label('CA'), 'CA$139 per month')
  assert.equal(annual('CA'), 'CA$1,390 per year')
  assert.equal(label('NZ'), 'NZ$139 per month')
  assert.equal(annual('NZ'), 'NZ$1,390 per year')
  for (const code of ['IE', 'DE', 'FR', 'NL', 'ES', 'IT']) {
    assert.equal(label(code), '€79 per month', code)
    assert.equal(annual(code), '€790 per year', code)
  }
  assert.equal(label('AE'), 'AED 364 per month')
  assert.equal(localPlanLabel('AED', 'annual'), null)
  assert.match(label('US'), /^\$\d+ per month$/)
  assert.match(annual('US'), /^\$[\d,]+ per year$/)
})

test('price modes: who gets a local price, who stays on USD', () => {
  assert.equal(priceModeForCountry('US'), 'us')
  for (const code of ['GB', 'AU', 'CA', 'NZ', 'IE', 'DE', 'FR', 'NL', 'ES', 'IT']) assert.equal(priceModeForCountry(code), 'local', code)
  assert.equal(priceModeForCountry('AE'), 'monthly-only')
  assert.equal(priceModeForCountry('IN'), 'usd')
  assert.equal(priceModeForCountry('OTHER'), 'usd')
  assert.equal(priceModeForCountry('ZZ'), 'us')
  for (const code of ['GB', 'AU', 'CA', 'NZ', 'DE', 'AE']) assert.equal(hasLocalPrice(code), true)
  for (const code of ['US', 'IN', 'OTHER', 'ZZ']) assert.equal(hasLocalPrice(code), false)
})

test('application price line keeps the server USD labels', () => {
  const text = applicationPriceLine({
    country: 'US',
    extraOffice: 'Each additional office is $99/month or $990/year.',
    usdMonthly: '$99 per month',
    usdAnnual: '$990 per year',
    now: Date.UTC(2026, 11, 3),
  })
  assert.equal(text, 'Prices in USD. $99 per month or $990 per year for your first office. Each additional office is $99/month or $990/year.')
})

test('application price line: US unchanged, everyone else sees price, currency name and a clear note', () => {
  const line = (country: string, extra = '', more: { visitorCountry?: string | null; touched?: boolean } = {}) =>
    applicationPriceLine({ country, extraOffice: extra, ...more, now: Date.UTC(2026, 11, 3) })
  assert.equal(line('US', EXTRA), `Prices in USD. $199 per month or $1,990 per year for your first office. ${EXTRA}`)
  assert.equal(line('US'), 'Prices in USD. $199 per month or $1,990 per year, per office.')
  assert.equal(line('US', EXTRA, { visitorCountry: 'US' }), `Prices in USD. $199 per month or $1,990 per year for your first office. ${EXTRA}`)
  assert.equal(line('GB'), 'Your price: £79 per month or £790 per year, per office (British pounds, GBP).')
  assert.equal(line('AU'), 'Your price: A$129 per month or A$1,290 per year, per office (Australian dollars, AUD).')
  assert.equal(line('CA'), 'Your price: CA$139 per month or CA$1,390 per year, per office (Canadian dollars, CAD).')
  assert.equal(line('NZ'), 'Your price: NZ$139 per month or NZ$1,390 per year, per office (New Zealand dollars, NZD).')
  assert.equal(line('DE'), 'Your price: €79 per month or €790 per year, per office (euros, EUR).')
  assert.equal(line('AE'), 'Your price: AED 364 per month, per office (UAE dirhams, AED). Annual billing is not available in AED.')
  assert.equal(line('IN', EXTRA), `Prices in USD (US dollars) for your country. $199 per month or $1,990 per year for your first office. ${EXTRA}`)
  assert.match(line('OTHER'), /^Prices in USD \(US dollars\) for your country\. /)
  // A visitor abroad whose form still says US sees the "for your country" wording until they choose US themselves.
  assert.match(line('US', EXTRA, { visitorCountry: 'BR' }), /^Prices in USD \(US dollars\) for your country\. /)
  assert.match(line('US', EXTRA, { visitorCountry: 'BR', touched: true }), /^Prices in USD\. /)
})

test('pricing page view per country', () => {
  assert.deepEqual(pricingViewForCountry('US'), { mode: 'us', currency: 'USD', monthlyLabel: null, annualLabel: null })
  assert.deepEqual(pricingViewForCountry('GB'), { mode: 'local', currency: 'GBP', monthlyLabel: '£79 per month', annualLabel: '£790 per year' })
  assert.deepEqual(pricingViewForCountry('NZ'), { mode: 'local', currency: 'NZD', monthlyLabel: 'NZ$139 per month', annualLabel: 'NZ$1,390 per year' })
  assert.deepEqual(pricingViewForCountry('DE'), { mode: 'local', currency: 'EUR', monthlyLabel: '€79 per month', annualLabel: '€790 per year' })
  assert.deepEqual(pricingViewForCountry('AE'), { mode: 'monthly-only', currency: 'AED', monthlyLabel: 'AED 364 per month', annualLabel: null })
  assert.equal(pricingViewForCountry('IN').mode, 'usd')
  assert.equal(pricingViewForCountry('OTHER').mode, 'usd')
  assert.equal(pricingViewForCountry(null).mode, 'us')
})

test('country pages show the same price as the application', () => {
  for (const [code, config] of Object.entries(COUNTRY_PAGES)) {
    const currency = currencyForCountry(code)
    assert.equal(`${config.symbol}${config.price.toLocaleString('en-US')} per month`, knownPlanLabel(currency, 'monthly'), code)
    assert.equal(`${config.symbol}${config.priceAnnual.toLocaleString('en-US')} per year`, knownPlanLabel(currency, 'annual'), code)
    assert.equal(config.currency, currency, code)
  }
})

test('checkout price env matches the currency shown', () => {
  assert.equal(priceEnvName(currencyForCountry('GB'), 'monthly'), 'STRIPE_DOCTOR_PRICE_GBP_MONTHLY')
  assert.equal(priceEnvName(currencyForCountry('AU'), 'annual'), 'STRIPE_DOCTOR_PRICE_AUD_ANNUAL')
  assert.equal(priceEnvName(currencyForCountry('CA'), 'monthly'), 'STRIPE_DOCTOR_PRICE_CAD_MONTHLY')
  assert.equal(priceEnvName(currencyForCountry('NZ'), 'annual'), 'STRIPE_DOCTOR_PRICE_NZD_ANNUAL')
  assert.equal(priceEnvName(currencyForCountry('DE'), 'monthly'), 'STRIPE_DOCTOR_PRICE_EUR_MONTHLY')
  assert.equal(priceEnvName(currencyForCountry('AE'), 'monthly'), 'STRIPE_DOCTOR_PRICE_AED_MONTHLY')
  assert.equal(priceEnvName(currencyForCountry('US'), 'monthly'), 'STRIPE_DOCTOR_PRICE_USD_MONTHLY')
})

test('links and labels', () => {
  assert.equal(countryPagePath('GB'), '/uk')
  assert.equal(countryPagePath('UK'), '/uk')
  assert.equal(countryPagePath('AU'), '/au')
  assert.equal(countryPagePath('CA'), '/ca')
  assert.equal(countryPagePath('US'), null)
  assert.equal(countryPagePath('NZ'), null)
  assert.equal(applyHrefForCountry('GB'), '/get-started?country=GB')
  assert.equal(applyHrefForCountry('au'), '/get-started?country=AU')
  assert.equal(applyHrefForCountry('nz'), '/get-started?country=NZ')
  assert.equal(applyHrefForCountry('zz'), '/get-started')
  assert.equal(countryNameForSentence('GB'), 'the United Kingdom')
  assert.equal(countryNameForSentence('AU'), 'Australia')
  assert.equal(changeCountryLabel('GB'), 'Not in the United Kingdom? Change country')
  assert.equal(changeCountryLabel('US'), 'Not in the United States? Change country')
  assert.equal(changeCountryLabel('OTHER'), 'Choose your country')
  assert.equal(normalizeApplicationCountry('uk'), 'GB')
  assert.equal(normalizeApplicationCountry('xx'), null)
  assert.equal(currencyName('NZD'), 'New Zealand dollars')
  assert.deepEqual(splitPlanLabel('£79 per month'), { amount: '£79', unit: 'mo' })
  assert.deepEqual(splitPlanLabel('A$1,290 per year'), { amount: 'A$1,290', unit: 'yr' })
  assert.deepEqual(splitPlanLabel('AED 364 per month'), { amount: 'AED 364', unit: 'mo' })
  assert.equal(splitPlanLabel('Monthly (NZD)'), null)
})
