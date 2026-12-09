import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  TV_CHECKOUT_OPENS_AT_DEFAULT,
  TV_CHECKOUT_OPENS_LABEL,
  TV_CHECKOUT_CLOSED_MESSAGE,
  checkoutClosedMessage,
  checkoutIsOpen,
  midnightEastern,
  resolveCheckoutOpensAt,
} from './checkout-window.ts'

test('checkout opens at midnight Eastern on January 1, 2027', () => {
  assert.equal(TV_CHECKOUT_OPENS_AT_DEFAULT, '2027-01-01T05:00:00.000Z')
  assert.equal(midnightEastern('2027-01-01').toISOString(), TV_CHECKOUT_OPENS_AT_DEFAULT)
  assert.equal(checkoutIsOpen(new Date('2026-12-31T23:59:59-05:00'), {}), false)
  assert.equal(checkoutIsOpen(new Date('2027-01-01T00:00:00-05:00'), {}), true)
  assert.equal(checkoutIsOpen(new Date('2026-12-31T23:59:59.000Z'), {}), false)
  assert.equal(checkoutIsOpen(new Date('2027-01-01T05:00:00.000Z'), {}), true)
})

test('a visitor on December 5, 2026 cannot check out', () => {
  assert.equal(checkoutIsOpen(new Date('2026-12-05T20:00:00-05:00'), {}), false)
  assert.equal(checkoutClosedMessage(), 'Checkout opens January 1, 2027.')
  assert.equal(TV_CHECKOUT_OPENS_LABEL, 'January 1, 2027')
  assert.equal(TV_CHECKOUT_CLOSED_MESSAGE, checkoutClosedMessage())
})

test('NEUROCHIRO_TV_CHECKOUT_OPENS_AT can open checkout early for a preview test', () => {
  const env = { NEUROCHIRO_TV_CHECKOUT_OPENS_AT: '2026-12-01T00:00:00.000Z' }
  assert.equal(checkoutIsOpen(new Date('2026-12-05T12:00:00.000Z'), env), true)
  assert.equal(resolveCheckoutOpensAt(env).toISOString(), '2026-12-01T00:00:00.000Z')
})

test('a date-only override is read as midnight Eastern that day', () => {
  const env = { NEUROCHIRO_TV_CHECKOUT_OPENS_AT: '2027-06-01' }
  assert.equal(resolveCheckoutOpensAt(env).toISOString(), midnightEastern('2027-06-01').toISOString())
  // June 1, 2027 is EDT (UTC-4)
  assert.equal(resolveCheckoutOpensAt(env).toISOString(), '2027-06-01T04:00:00.000Z')
})

test('an invalid override falls back to January 1, 2027', () => {
  const env = { NEUROCHIRO_TV_CHECKOUT_OPENS_AT: 'not-a-date' }
  assert.equal(resolveCheckoutOpensAt(env).toISOString(), TV_CHECKOUT_OPENS_AT_DEFAULT)
})
