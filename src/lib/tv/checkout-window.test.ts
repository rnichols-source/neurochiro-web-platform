import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  TV_CHECKOUT_OPENS_AT_DEFAULT,
  TV_CHECKOUT_CLOSED_MESSAGE,
  checkoutClosedMessage,
  checkoutIsOpen,
  midnightEastern,
  resolveCheckoutOpensAt,
} from './checkout-window.ts'

test('checkout is open now for prepay reservations (no Jan 1 lock)', () => {
  assert.equal(TV_CHECKOUT_OPENS_AT_DEFAULT, '2026-12-08T05:00:00.000Z')
  assert.equal(midnightEastern('2026-12-08').toISOString(), TV_CHECKOUT_OPENS_AT_DEFAULT)
  assert.equal(checkoutIsOpen(new Date('2026-12-08T21:00:00-05:00'), {}), true)
  assert.equal(checkoutIsOpen(new Date('2026-12-31T23:59:59-05:00'), {}), true)
  assert.equal(checkoutIsOpen(new Date('2027-01-01T00:00:00-05:00'), {}), true)
})

test('the pause message has no dashes and does not mention January 1', () => {
  assert.equal(TV_CHECKOUT_CLOSED_MESSAGE, checkoutClosedMessage())
  assert.ok(!/[\u2013\u2014]/.test(TV_CHECKOUT_CLOSED_MESSAGE))
  assert.ok(!TV_CHECKOUT_CLOSED_MESSAGE.includes('January 1'))
})

test('NEUROCHIRO_TV_CHECKOUT_OPENS_AT set to a future time pauses checkout (emergency only)', () => {
  const env = { NEUROCHIRO_TV_CHECKOUT_OPENS_AT: '2026-12-20T00:00:00.000Z' }
  assert.equal(checkoutIsOpen(new Date('2026-12-10T12:00:00.000Z'), env), false)
  assert.equal(resolveCheckoutOpensAt(env).toISOString(), '2026-12-20T00:00:00.000Z')
})

test('a date-only override is read as midnight Eastern that day', () => {
  const env = { NEUROCHIRO_TV_CHECKOUT_OPENS_AT: '2027-06-01' }
  assert.equal(resolveCheckoutOpensAt(env).toISOString(), '2027-06-01T04:00:00.000Z')
})

test('an invalid override falls back to the open default', () => {
  const env = { NEUROCHIRO_TV_CHECKOUT_OPENS_AT: 'not-a-date' }
  assert.equal(resolveCheckoutOpensAt(env).toISOString(), TV_CHECKOUT_OPENS_AT_DEFAULT)
})
