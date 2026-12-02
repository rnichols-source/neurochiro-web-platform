/** Receipt facts for the welcome email, read from a paid Stripe invoice. Pure, so it is easy to test. */

export type ReceiptDetails = {
  /** Hosted Stripe invoice page. */
  url: string
  /** "$199", or "$199.50". Empty when the amount is unknown. */
  amount: string
  /** "NeuroChiro Pro Monthly". Empty when the invoice does not name it. */
  planName: string
  /** Stripe invoice number, like E57PF3JG-0001. */
  invoiceNumber: string
  billing: 'monthly' | 'annual' | ''
  /** When the next charge happens. Null when it cannot be read. */
  renewsAt: Date | null
}

type Loose = Record<string, unknown>

export function formatMoney(amountCents: unknown, currency: unknown): string {
  const cents = typeof amountCents === 'number' && Number.isFinite(amountCents) ? amountCents : NaN
  if (!(cents > 0)) return ''
  const code = typeof currency === 'string' && /^[a-z]{3}$/i.test(currency) ? currency.toUpperCase() : 'USD'
  const whole = cents % 100 === 0
  try {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(cents / 100)
    return code === 'USD' ? formatted : `${formatted} ${code}`
  } catch {
    return ''
  }
}

type Line = { description?: unknown; amount?: unknown; period?: { start?: unknown; end?: unknown } }

function lineName(line: Line): string {
  const named = typeof line.description === 'string' ? line.description.trim() : ''
  const match = named.match(/^\d+\s*[x\u00d7]\s*(.+?)\s*\(at\s/i)
  const name = (match ? match[1] : named).trim()
  if (!name || /^\d/.test(name)) return ''
  return name.slice(0, 80)
}

function lineBilling(line: Line): 'monthly' | 'annual' | '' {
  const desc = typeof line.description === 'string' ? line.description : ''
  if (/\/\s*year|annual|yearly/i.test(desc)) return 'annual'
  if (/\/\s*month|monthly/i.test(desc)) return 'monthly'
  const start = Number(line.period?.start)
  const end = Number(line.period?.end)
  if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
    const days = (end - start) / 86400
    if (days >= 300) return 'annual'
    if (days >= 25 && days <= 35) return 'monthly'
  }
  return ''
}

export function receiptFromInvoice(invoice: Loose | null | undefined): ReceiptDetails | null {
  if (!invoice) return null
  const url = typeof invoice.hosted_invoice_url === 'string' ? invoice.hosted_invoice_url : ''
  if (!url.startsWith('https://invoice.stripe.com/')) return null
  const rawLines = (invoice.lines as { data?: unknown } | undefined)?.data
  const lines: Line[] = Array.isArray(rawLines) ? rawLines : []
  const line: Line = lines.find((item) => Number(item?.amount) > 0) || lines[0] || {}
  const end = Number(line.period?.end)
  return {
    url,
    amount: formatMoney(invoice.amount_paid, invoice.currency),
    planName: lineName(line),
    invoiceNumber: typeof invoice.number === 'string' ? invoice.number.trim().slice(0, 40) : '',
    billing: lineBilling(line),
    renewsAt: Number.isFinite(end) && end > 0 ? new Date(end * 1000) : null,
  }
}

export function longDate(at: Date): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }).format(at)
}

/** "That's $199 for NeuroChiro Pro Monthly (invoice E57PF3JG-0001), billed monthly. Your next renewal is January 2, 2027." */
export function receiptSentence(receipt: ReceiptDetails): string {
  const parts: string[] = []
  if (receipt.amount) {
    const plan = receipt.planName ? ` for ${receipt.planName}` : ''
    const invoice = receipt.invoiceNumber ? ` (invoice ${receipt.invoiceNumber})` : ''
    const billed = receipt.billing === 'monthly' ? ', billed monthly' : receipt.billing === 'annual' ? ', billed every 12 months' : ''
    parts.push(`That's ${receipt.amount}${plan}${invoice}${billed}.`)
  }
  if (receipt.renewsAt && receipt.billing) parts.push(`Your next renewal is ${longDate(receipt.renewsAt)}.`)
  return parts.join(' ')
}
