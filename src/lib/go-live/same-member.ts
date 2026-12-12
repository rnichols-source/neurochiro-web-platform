/**
 * Pure rules for "is this the same member as another listing?".
 *
 * Go-live and reconciliation used to look only at the one doctor row a Stripe
 * customer or billing email pointed at. When a member had a second row (for
 * example a self-signup with a different email), a renewal on that second row
 * ran the full new-member go-live: welcome email, text, agreement link, and a
 * launch handoff, even though the member had been live for months.
 *
 * These helpers decide, from plain rows, whether a target row has a live twin
 * and whether an automatic go-live must stop. No database access here.
 */

export type MemberRow = {
  id: string
  email?: string | null
  emails?: Array<string | null | undefined>
  firstName?: string | null
  lastName?: string | null
  city?: string | null
  state?: string | null
  userId?: string | null
  stripeCustomerId?: string | null
  phones?: Array<string | null | undefined>
  verificationStatus?: string | null
  isApproved?: boolean | null
  /** An ok welcome step exists for this row. */
  welcomeOk?: boolean
  duplicateOf?: string | null
}

const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'mac.com', 'aol.com', 'comcast.net', 'att.net', 'protonmail.com', 'proton.me',
  'ymail.com', 'gmx.com', 'mail.com', 'verizon.net', 'sbcglobal.net', 'bellsouth.net', 'cox.net',
])

function clean(value: string | null | undefined): string {
  return (value || '').trim().toLowerCase()
}

export function memberEmails(row: MemberRow): string[] {
  const out = new Set<string>()
  for (const value of [row.email, ...(row.emails || [])]) {
    const email = clean(value)
    if (email.includes('@')) out.add(email)
  }
  return [...out]
}

/** Business email domain, or null for free mail providers. */
export function businessDomain(email: string | null | undefined): string | null {
  const value = clean(email)
  const at = value.lastIndexOf('@')
  if (at < 0) return null
  const domain = value.slice(at + 1)
  if (!domain || !domain.includes('.') || FREE_MAIL.has(domain)) return null
  return domain
}

export function memberPhoneKeys(row: MemberRow): string[] {
  const out = new Set<string>()
  for (const value of row.phones || []) {
    const digits = (value || '').replace(/\D/g, '')
    if (digits.length < 10) continue
    out.add((digits.length === 11 || digits.length === 12) && digits.startsWith('1') ? digits.slice(1, 11) : digits)
  }
  return [...out]
}

function nameTokens(value: string | null | undefined): string[] {
  return clean(value)
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/[\s-]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && token !== 'dr')
}

function sharesAny(left: string[], right: string[]): boolean {
  if (!left.length || !right.length) return false
  const set = new Set(left)
  return right.some((value) => set.has(value))
}

export function isPublicLive(row: Pick<MemberRow, 'verificationStatus' | 'isApproved'>): boolean {
  return clean(row.verificationStatus) === 'verified' || row.isApproved === true
}

/**
 * True when two different rows are very likely the same doctor.
 *
 * The same login is always the same person. Every other signal also needs the same first name,
 * because partners in one practice often share an office email, phone, or Stripe customer.
 */
export function isSameMember(a: MemberRow, b: MemberRow): boolean {
  if (!a.id || !b.id || a.id === b.id) return false
  if (a.userId && b.userId && a.userId === b.userId) return true
  const firstA = clean(a.firstName)
  const firstB = clean(b.firstName)
  if (!firstA || firstA !== firstB) return false
  if (sharesAny(memberEmails(a), memberEmails(b))) return true
  if (a.stripeCustomerId && b.stripeCustomerId && a.stripeCustomerId === b.stripeCustomerId) return true
  if (sharesAny(memberPhoneKeys(a), memberPhoneKeys(b))) return true
  const domainsA = memberEmails(a).map(businessDomain).filter((value): value is string => Boolean(value))
  const domainsB = memberEmails(b).map(businessDomain).filter((value): value is string => Boolean(value))
  if (sharesAny(domainsA, domainsB)) return true
  const surnameOverlap = sharesAny(nameTokens(a.lastName), nameTokens(b.lastName))
  const sameCity = Boolean(clean(a.city) && clean(a.city) === clean(b.city))
  const sameState = Boolean(clean(a.state) && clean(a.state) === clean(b.state))
  return surnameOverlap && (sameCity || sameState)
}

export type ExistingMemberStop =
  | { stop: false }
  | { stop: true; reason: 'duplicate_of' | 'existing_member' | 'renewal'; liveDoctorId: string | null; line: string }

function label(row: MemberRow): string {
  const name = [row.firstName, row.lastName].map((part) => (part || '').trim()).filter(Boolean).join(' ')
  return name ? `Dr. ${name}` : row.id
}

/**
 * Decide whether an automatic go-live (Stripe or reconciliation) must stop for `target`.
 *
 * Stops when:
 * - the row is already marked as a duplicate of another listing,
 * - another row for the same member is publicly live or already had its welcome,
 * - the payment is a renewal and this row never had a welcome (a renewal never starts a first go-live).
 *
 * A renewal stop only means "do not send a first go-live". It is not a payment to review.
 * Use stopNeedsReview before emailing. Duplicate and live-twin stops still are.
 */
export function planExistingMemberStop(input: {
  target: MemberRow
  others: MemberRow[]
  renewal?: boolean
}): ExistingMemberStop {
  const { target } = input
  if (target.duplicateOf) {
    return {
      stop: true,
      reason: 'duplicate_of',
      liveDoctorId: target.duplicateOf,
      line: `Go-live stopped for ${label(target)} (${target.id}): this row is marked as a duplicate of ${target.duplicateOf}. Nothing was sent.`,
    }
  }
  const twin = input.others
    .filter((row) => isSameMember(target, row))
    .sort((left, right) => Number(isPublicLive(right)) - Number(isPublicLive(left)))
    .find((row) => isPublicLive(row) || row.welcomeOk === true)
  if (twin) {
    return {
      stop: true,
      reason: 'existing_member',
      liveDoctorId: twin.id,
      line: `Go-live stopped for ${label(target)} (${target.id}): the same member already has a live listing (${twin.id}). Nothing was sent. Check which row should hold the Stripe subscription.`,
    }
  }
  if (input.renewal === true && target.welcomeOk !== true) {
    return {
      stop: true,
      reason: 'renewal',
      liveDoctorId: null,
      line: `Go-live stopped for ${label(target)} (${target.id}): the payment is a renewal, and renewals never start a first go-live. Nothing was sent.`,
    }
  }
  return { stop: false }
}

/** True when a stop should be emailed as a payment to review. A renewal stop never is. */
export function stopNeedsReview(stop: ExistingMemberStop): boolean {
  return stop.stop === true && stop.reason !== 'renewal'
}

/** Renewal invoices: never a first purchase. */
export function invoiceIsRenewalReason(billingReason: string | null | undefined): boolean {
  const reason = (billingReason || '').trim()
  return reason === 'subscription_cycle' || reason === 'subscription_update' || reason === 'subscription_threshold'
}
