import type { AgreementPlan } from './text.ts'

/** Public page where a doctor fills in and signs before paying. Share this instead of a bare Stripe link. */
export const AGREEMENT_PAGE_PATH = '/membership-agreement'

/** client_reference_id prefix that tells the Stripe webhook which signed agreement a Payment Link payment belongs to. */
export const AGREEMENT_REF_PREFIX = 'agr_'

export function agreementPagePath(plan: AgreementPlan, source = ''): string {
  const params = new URLSearchParams({ plan })
  const clean = source.replace(/[^a-z0-9_-]/gi, '').slice(0, 40)
  if (clean) params.set('source', clean)
  return `${AGREEMENT_PAGE_PATH}?${params.toString()}`
}

/** Adds the agreement reference (and the email, so Stripe prefills it) to a Stripe Payment Link. */
export function paymentLinkWithAgreement(url: string, agreementId: string, email: string): string {
  const parsed = new URL(url)
  parsed.searchParams.set('client_reference_id', `${AGREEMENT_REF_PREFIX}${agreementId}`)
  if (email) parsed.searchParams.set('prefilled_email', email)
  return parsed.toString()
}

export function agreementIdFromReference(reference: unknown): string | null {
  if (typeof reference !== 'string' || !reference.startsWith(AGREEMENT_REF_PREFIX)) return null
  const id = reference.slice(AGREEMENT_REF_PREFIX.length)
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : null
}

/** Join links on marketing pages: an internal path gets ?source=, a Stripe link gets the old tracking reference. */
export function joinHref(base: string, source: string): string {
  if (!base) return '#'
  if (base.startsWith('/')) return `${base}${base.includes('?') ? '&' : '?'}source=${encodeURIComponent(source)}`
  return `${base}${base.includes('?') ? '&' : '?'}client_reference_id=pro_${source}`
}
