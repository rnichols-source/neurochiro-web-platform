import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatMoney, receiptFromInvoice, receiptSentence } from './receipt.ts'

const MONTHLY = {
  hosted_invoice_url: 'https://invoice.stripe.com/i/acct_x/live_abc?s=ap',
  number: 'AZ2VADZS-0001',
  amount_paid: 19900,
  currency: 'usd',
  lines: { data: [{ amount: 19900, description: '1 \u00d7 NeuroChiro Pro Monthly (at $199.00 / month)', period: { start: 1796238235, end: 1798916635 } }] },
}

describe('receipt details', () => {
  it('reads amount, plan, invoice number, billing and renewal from a paid invoice', () => {
    const receipt = receiptFromInvoice(MONTHLY)
    assert.ok(receipt)
    assert.equal(receipt.amount, '$199')
    assert.equal(receipt.planName, 'NeuroChiro Pro Monthly')
    assert.equal(receipt.invoiceNumber, 'AZ2VADZS-0001')
    assert.equal(receipt.billing, 'monthly')
    assert.equal(receiptSentence(receipt), "That's $199 for NeuroChiro Pro Monthly (invoice AZ2VADZS-0001), billed monthly. Your next renewal is January 2, 2027.")
  })

  it('says every 12 months for an annual plan', () => {
    const receipt = receiptFromInvoice({
      ...MONTHLY,
      amount_paid: 99000,
      lines: { data: [{ amount: 99000, description: '1 \u00d7 NeuroChiro Pro Annual (at $990.00 / year)', period: { start: 1796000000, end: 1827536000 } }] },
    })
    assert.ok(receipt)
    assert.equal(receipt.billing, 'annual')
    assert.match(receiptSentence(receipt), /\$990 for NeuroChiro Pro Annual .*billed every 12 months\./)
  })

  it('uses the period length when the description is not helpful', () => {
    const receipt = receiptFromInvoice({ ...MONTHLY, lines: { data: [{ amount: 19900, description: 'Membership', period: { start: 1796000000, end: 1798592000 } }] } })
    assert.equal(receipt?.billing, 'monthly')
    assert.equal(receipt?.planName, 'Membership')
  })

  it('says nothing it cannot read and rejects non Stripe links', () => {
    assert.equal(receiptFromInvoice(null), null)
    assert.equal(receiptFromInvoice({ ...MONTHLY, hosted_invoice_url: 'https://evil.example/i/1' }), null)
    const bare = receiptFromInvoice({ hosted_invoice_url: 'https://invoice.stripe.com/i/acct_x/live_abc' })
    assert.ok(bare)
    assert.equal(receiptSentence(bare), '')
  })

  it('formats money without cents when whole, and names other currencies', () => {
    assert.equal(formatMoney(19900, 'usd'), '$199')
    assert.equal(formatMoney(19950, 'usd'), '$199.50')
    assert.match(formatMoney(12900, 'aud'), /129.*AUD/)
    assert.equal(formatMoney(0, 'usd'), '')
  })
})
