import { parseVercelGeo } from '../directory/home-geo.ts'
import { APPLICATION_COUNTRIES } from './countries.ts'
import { currencyForCountry, type DoctorCurrency } from './prices.ts'
import { countryFromPhone } from './signup-country.ts'

type HeaderSource = { get(name: string): string | null }

const APPLICATION_CODES = new Set<string>(APPLICATION_COUNTRIES.map((item) => item.code))

/** Currencies that have a printed local price today. Others fall back to USD until a price is set. */
const LOCAL_PRICE_CURRENCIES = new Set<DoctorCurrency>(['GBP', 'AUD', 'CAD'])

/** Country landing pages that exist. Keyed by ISO code. */
const COUNTRY_PAGE_PATHS: Record<string, string> = { GB: '/uk', AU: '/au', CA: '/ca' }

/** ISO code in the application country list, or null. UK is read as GB. */
export function normalizeApplicationCountry(raw: string | null | undefined): string | null {
  let code = String(raw ?? '').trim().toUpperCase()
  if (code === 'UK') code = 'GB'
  return APPLICATION_CODES.has(code) ? code : null
}

/** True when the country has a printed local price (UK, Australia, Canada). */
export function hasLocalPrice(country: string | null | undefined): boolean {
  const code = normalizeApplicationCountry(country)
  return !!code && LOCAL_PRICE_CURRENCIES.has(currencyForCountry(code))
}

/** Country from the Vercel header. Null when missing, junk, or not one that has a local price. */
export function geoCountryFromHeaders(headers: HeaderSource): string | null {
  const code = normalizeApplicationCountry(parseVercelGeo(headers).countryCode)
  return code && hasLocalPrice(code) ? code : null
}

/**
 * Starting country for the application page.
 * Order: ?country=XX, then (outside production) x-test-country, then the Vercel geo header, then US.
 */
export function initialApplicationCountry(input: {
  headers: HeaderSource
  queryCountry?: string | null
  production?: boolean
}): string {
  const fromQuery = normalizeApplicationCountry(input.queryCountry)
  if (fromQuery) return fromQuery
  if (!input.production) {
    const fromTest = normalizeApplicationCountry(input.headers.get('x-test-country'))
    if (fromTest) return fromTest
  }
  return geoCountryFromHeaders(input.headers) || 'US'
}

/** Visitor country for the pricing page. Same rules as above without the query param. Null means show US pricing. */
export function visitorCountryFromHeaders(headers: HeaderSource, production = true): string | null {
  if (!production) {
    const fromTest = normalizeApplicationCountry(headers.get('x-test-country'))
    if (fromTest) return fromTest
  }
  return geoCountryFromHeaders(headers)
}

/**
 * Next country as the visitor types. A manual dropdown choice always wins.
 * An unrecognized phone or email never resets the country.
 */
export function nextSignupCountry(input: {
  current: string
  touched: boolean
  phone?: string | null
  email?: string | null
}): string {
  if (input.touched) return input.current
  const fromPhone = countryFromPhone(input.phone)
  if (fromPhone) return fromPhone
  const domain = (input.email || '').trim().toLowerCase().split('@')[1] || ''
  if (domain === 'ca' || domain.endsWith('.ca')) return 'CA'
  return input.current
}

export function countryPagePath(country: string | null | undefined): string | null {
  const code = normalizeApplicationCountry(country)
  return code ? COUNTRY_PAGE_PATHS[code] || null : null
}

export function applyHrefForCountry(country: string | null | undefined): string {
  const code = normalizeApplicationCountry(country)
  return code ? `/get-started?country=${code}` : '/get-started'
}

const WITH_THE: Record<string, string> = { US: 'the United States', GB: 'the United Kingdom', AE: 'the United Arab Emirates', NL: 'the Netherlands' }

/** Country name that reads right after "in", for example "the United Kingdom". */
export function countryNameForSentence(country: string): string {
  const code = normalizeApplicationCountry(country) || 'US'
  if (WITH_THE[code]) return WITH_THE[code]
  if (code === 'OTHER') return 'your country'
  return APPLICATION_COUNTRIES.find((item) => item.code === code)?.name || code
}

/** "£79 per month" into { amount: "£79", unit: "mo" }. Null when the label has another shape. */
export function splitPlanLabel(label: string): { amount: string; unit: 'mo' | 'yr' } | null {
  const match = /^(\S+) per (month|year)$/.exec(label.trim())
  return match ? { amount: match[1], unit: match[2] === 'month' ? 'mo' : 'yr' } : null
}
