import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { COUNTRY_PAGES } from './country-pages.ts'
import { foundingCheckoutFields, foundingCheckoutPath } from './founding-checkout.ts'
import { ONBOARDING_CONFIG } from './onboarding-config.ts'

const RETIRED = [
  'plink_1USyTjQ4WJOENoxr6bUuFdiA',
  'plink_1UT0J2Q4WJOENoxr9jct4mkY',
  'plink_1UXT8vQ4WJOENoxrEIV6h1O9',
  'plink_1UXT8xQ4WJOENoxr1TZlNvbO',
  'plink_1UXT8yQ4WJOENoxr5aJtxnKR',
  'plink_1UXT91Q4WJOENoxrrXRFXW0K',
  'plink_1UT0sUQ4WJOENoxrEmCRjxu0',
  'buy.stripe.com/cNieVfdfh53SbCK8M47wA10',
  'buy.stripe.com/eVq5kFgrtgMA5em0fy7wA12',
  'buy.stripe.com/8x28wR5MP7c04ai9Q87wA11',
  'buy.stripe.com/14A00ldfh3ZO9uC9Q87wA0Z',
  'buy.stripe.com/8x28wRejlfIw9uC0fy7wA18',
  'buy.stripe.com/aFa3cxb7953SbCK9Q87wA19',
  'buy.stripe.com/8x27sNejl8g49uC8M47wA1a',
  'buy.stripe.com/3cIfZjfnp2VK5em9Q87wA1b',
  'buy.stripe.com/5kQ6oJ6QT1RG8qy5zS7wA16',
]

function filesUnder(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === 'founding-checkout.test.ts') continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) filesUnder(full, out)
    else if (/\.(ts|tsx|js|mjs|md|json)$/.test(name)) out.push(full)
  }
  return out
}

test('retired international payment links are not referenced', () => {
  const root = join(import.meta.dirname, '../..')
  const hits: string[] = []
  for (const file of filesUnder(join(root, 'src'))) {
    const text = readFileSync(file, 'utf8')
    for (const needle of RETIRED) {
      if (text.includes(needle)) hits.push(`${file} ${needle}`)
    }
  }
  assert.deepEqual(hits, [])
})

test('founding pages checkout in local currency and return to the welcome page', () => {
  assert.equal(COUNTRY_PAGES.AU.stripeUrl, foundingCheckoutPath('au', 'monthly'))
  assert.equal(COUNTRY_PAGES.AU.stripeUrlAnnual, foundingCheckoutPath('au', 'annual'))
  assert.equal(COUNTRY_PAGES.CA.stripeUrl, foundingCheckoutPath('ca', 'monthly'))
  assert.equal(COUNTRY_PAGES.CA.stripeUrlAnnual, foundingCheckoutPath('ca', 'annual'))
  assert.equal(COUNTRY_PAGES.GB.stripeUrl, foundingCheckoutPath('uk', 'monthly'))
  assert.equal(COUNTRY_PAGES.GB.stripeUrlAnnual, foundingCheckoutPath('uk', 'annual'))
  assert.equal(COUNTRY_PAGES.AU.price, 159)
  assert.equal(COUNTRY_PAGES.AU.priceAnnual, 1590)

  const au = foundingCheckoutFields({
    routeSlug: 'au',
    billing: 'monthly',
    priceId: 'price_member_month',
    siteUrl: 'https://neurochiro.co/',
  })
  assert.equal(au?.currency, 'aud')
  assert.equal(au?.success_url, 'https://neurochiro.co/au/welcome?session_id={CHECKOUT_SESSION_ID}')
  assert.equal(au?.cancel_url, 'https://neurochiro.co/au')
  assert.equal(au?.line_items[0]?.price, 'price_member_month')
  assert.equal(au?.metadata.plan, 'member')

  const uk = foundingCheckoutFields({
    routeSlug: 'uk',
    billing: 'annual',
    priceId: 'price_member_year',
    siteUrl: 'https://neurochiro.co',
  })
  assert.equal(uk?.currency, 'gbp')
  assert.equal(uk?.success_url, 'https://neurochiro.co/uk/welcome?session_id={CHECKOUT_SESSION_ID}')

  const ca = foundingCheckoutFields({
    routeSlug: 'ca',
    billing: 'monthly',
    priceId: 'price_member_month',
    siteUrl: 'https://neurochiro.co',
  })
  assert.equal(ca?.currency, 'cad')
  assert.equal(ca?.success_url, 'https://neurochiro.co/ca/welcome?session_id={CHECKOUT_SESSION_ID}')

  assert.equal(ONBOARDING_CONFIG.PAYMENT_LINKS.AU.monthly.url, 'https://neurochiro.co/au/checkout?billing=monthly')
  assert.equal(ONBOARDING_CONFIG.PAYMENT_LINKS.CA.annual.url, 'https://neurochiro.co/ca/checkout?billing=annual')
  assert.equal(ONBOARDING_CONFIG.PAYMENT_LINKS.GB.monthly.url, 'https://neurochiro.co/uk/checkout?billing=monthly')
  assert.equal(ONBOARDING_CONFIG.PAYMENT_LINKS.AU.monthly.url.includes('buy.stripe.com'), false)
})
