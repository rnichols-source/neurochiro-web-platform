import { parseVercelGeo } from '../directory/home-geo.ts'
import { APPLICATION_COUNTRIES } from './countries.ts'
import { currencyForCountry, knownPlanLabel, localPlanLabel, type BillingCycle, type DoctorCurrency } from './prices.ts'
import { countryFromPhone } from './signup-country.ts'

type HeaderSource = { get(name: string): string | null }

const APPLICATION_CODES = new Set<string>(APPLICATION_COUNTRIES.map((item) => item.code))

/** Country landing pages that exist. Keyed by ISO code. */
const COUNTRY_PAGE_PATHS: Record<string, string> = { GB: '/uk', AU: '/au', CA: '/ca' }

const CURRENCY_NAMES: Record<DoctorCurrency, string> = {
  USD: 'US dollars',
  CAD: 'Canadian dollars',
  AUD: 'Australian dollars',
  GBP: 'British pounds',
  NZD: 'New Zealand dollars',
  EUR: 'euros',
  AED: 'UAE dirhams',
}

export function currencyName(currency: DoctorCurrency): string {
  return CURRENCY_NAMES[currency]
}

/** ISO code in the application country list, or null. UK is read as GB. */
export function normalizeApplicationCountry(raw: string | null | undefined): string | null {
  let code = String(raw ?? '').trim().toUpperCase()
  if (code === 'UK') code = 'GB'
  return APPLICATION_CODES.has(code) ? code : null
}

/** Any two-letter ISO code, UK read as GB. Null for anything else. */
export function normalizeIso(raw: string | null | undefined): string | null {
  let code = String(raw ?? '').trim().toUpperCase()
  if (code === 'UK') code = 'GB'
  return /^[A-Z]{2}$/.test(code) ? code : null
}

/**
 * How a country is priced.
 * us: the US plan. usd: another country that pays in USD. local: monthly and annual in its own currency.
 * monthly-only: its own currency, monthly only (the annual price is not a subscription in Stripe).
 */
export type PriceMode = 'us' | 'usd' | 'local' | 'monthly-only'

export function priceModeForCountry(country: string | null | undefined): PriceMode {
  const code = normalizeApplicationCountry(country) || 'US'
  if (code === 'US') return 'us'
  const currency = currencyForCountry(code)
  if (currency === 'USD') return 'usd'
  const monthly = localPlanLabel(currency, 'monthly')
  const annual = localPlanLabel(currency, 'annual')
  if (monthly && annual) return 'local'
  if (monthly) return 'monthly-only'
  return 'usd'
}

/** True when the country has a printed local price (UK, Australia, Canada, New Zealand, euro countries, UAE). */
export function hasLocalPrice(country: string | null | undefined): boolean {
  const mode = priceModeForCountry(country)
  return mode === 'local' || mode === 'monthly-only'
}

/** Any detected country from the Vercel header, any other ISO code included. Null when missing or junk. */
export function detectedCountryFromHeaders(headers: HeaderSource): string | null {
  return normalizeIso(parseVercelGeo(headers).countryCode)
}

/** Country from the Vercel header that has a printed local price, in the application list. */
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

/**
 * Country the visitor is in, for wording only. ?country=XX, then (outside production) x-test-country,
 * then the Vercel header. Any ISO code, listed or not. Null when unknown.
 */
export function visitorCountryForCopy(input: {
  headers: HeaderSource
  queryCountry?: string | null
  production?: boolean
}): string | null {
  const fromQuery = normalizeIso(input.queryCountry)
  if (fromQuery) return fromQuery
  if (!input.production) {
    const fromTest = normalizeIso(input.headers.get('x-test-country'))
    if (fromTest) return fromTest
  }
  return detectedCountryFromHeaders(input.headers)
}

/** Detected country for the pricing page API. Any ISO code. Null means unknown. */
export function visitorCountryFromHeaders(headers: HeaderSource, production = true): string | null {
  if (!production) {
    const fromTest = normalizeIso(headers.get('x-test-country'))
    if (fromTest) return fromTest
  }
  return detectedCountryFromHeaders(headers)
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

/** The "Not in X? Change country" line. "Another country" has no name to put after "Not in". */
export function changeCountryLabel(country: string): string {
  const code = normalizeApplicationCountry(country) || 'US'
  return code === 'OTHER' ? 'Choose your country' : `Not in ${countryNameForSentence(code)}? Change country`
}

/** "£79 per month" into { amount: "£79", unit: "mo" }. Null when the label has another shape. */
export function splitPlanLabel(label: string): { amount: string; unit: 'mo' | 'yr' } | null {
  const match = /^(.+) per (month|year)$/.exec(label.trim())
  return match ? { amount: match[1], unit: match[2] === 'month' ? 'mo' : 'yr' } : null
}

/**
 * The price sentence on the application page.
 * US keeps today's copy. Everyone else gets their price, the currency name, and "for your country" when it is USD.
 */
export function applicationPriceLine(input: {
  country: string
  /** Country the visitor appears to be in, any ISO code. Null when unknown. */
  visitorCountry?: string | null
  /** True once the visitor picked a country by hand. */
  touched?: boolean
  /** extraOfficeCopy() text for USD, empty when none. */
  extraOffice?: string
  /** Server-computed USD labels. Required for the browser, which cannot see Stripe price ids. */
  usdMonthly?: string
  usdAnnual?: string
  now?: number
}): string {
  const code = normalizeApplicationCountry(input.country) || 'US'
  const currency = currencyForCountry(code)
  const monthly = currency === 'USD' && input.usdMonthly
    ? input.usdMonthly
    : knownPlanLabel(currency, 'monthly', input.now)
  const annual = currency === 'USD' && input.usdAnnual
    ? input.usdAnnual
    : knownPlanLabel(currency, 'annual', input.now)
  if (currency === 'USD') {
    const extra = (input.extraOffice || '').trim()
    const visitor = normalizeIso(input.visitorCountry)
    const abroad = code !== 'US' || (!input.touched && !!visitor && visitor !== 'US')
    if (!abroad) return `Prices in USD. ${monthly} or ${annual}${extra ? ` for your first office. ${extra}` : ', per office.'}`
    return `Prices in USD (${currencyName('USD')}) for your country. ${monthly} or ${annual} for your first office.${extra ? ` ${extra}` : ''}`
  }
  const name = `${currencyName(currency)}, ${currency}`
  if (priceModeForCountry(code) === 'monthly-only') {
    return `Your price: ${monthly}, per office (${name}). Annual billing is not available in ${currency}.`
  }
  return `Your price: ${monthly} or ${annual}, per office (${name}).`
}

export type PricingView = {
  mode: PriceMode
  currency: DoctorCurrency
  monthlyLabel: string | null
  annualLabel: string | null
}

/** What the pricing page shows for a country. USD modes carry no local labels. */
export function pricingViewForCountry(country: string | null | undefined): PricingView {
  const code = normalizeApplicationCountry(country) || 'US'
  const mode = priceModeForCountry(code)
  const currency = currencyForCountry(code)
  const cycle = (value: BillingCycle) => (mode === 'local' || mode === 'monthly-only' ? localPlanLabel(currency, value) : null)
  return { mode, currency, monthlyLabel: cycle('monthly'), annualLabel: cycle('annual') }
}
