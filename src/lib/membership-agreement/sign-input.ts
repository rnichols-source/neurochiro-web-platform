import { COMMITMENT_MONTHS, type AgreementPlan } from './text.ts'

export type AgreementFields = {
  fullName: string
  credentials: string
  practiceName: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  postalCode: string
  country: string
}

export type SignInput = AgreementFields & {
  plan: AgreementPlan
  signedName: string
  agreed: boolean
  signatureImage: string
}

export type CleanSignInput = SignInput & {
  commitmentMonths: number
  signatureMethod: 'typed' | 'drawn'
}

export const EMPTY_FIELDS: AgreementFields = {
  fullName: '',
  credentials: '',
  practiceName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'US',
}

const MAX_SIGNATURE_CHARS = 300_000

function text(value: unknown, max = 200): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** "Dr. Jane  Smith, DC" and "jane smith" are the same person for the typed signature check. */
export function normalizedName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^dr\.?\s+/, '')
    .replace(/,?\s*(d\.?c\.?|dc|dcm|phd|md)\.?$/, '')
    .replace(/[^a-z\s'-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function signatureMatchesName(signedName: string, fullName: string): boolean {
  const a = normalizedName(signedName)
  const b = normalizedName(fullName)
  return a.length >= 3 && a === b
}

export function commitmentMonthsFor(plan: AgreementPlan): number {
  return plan === 'monthly' ? COMMITMENT_MONTHS : 0
}

export function validateSignInput(raw: unknown): { ok: true; value: CleanSignInput } | { ok: false; error: string } {
  const source = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const plan = source.plan === 'annual' ? 'annual' : source.plan === 'monthly' ? 'monthly' : null
  if (!plan) return { ok: false, error: 'Choose monthly or annual.' }
  const value = {
    fullName: text(source.fullName, 120),
    credentials: text(source.credentials, 40),
    practiceName: text(source.practiceName, 160),
    email: text(source.email, 200).toLowerCase(),
    phone: text(source.phone, 40),
    address: text(source.address, 240),
    city: text(source.city, 120),
    state: text(source.state, 80),
    postalCode: text(source.postalCode, 20),
    country: text(source.country, 60) || 'US',
    plan,
    signedName: text(source.signedName, 120),
    agreed: source.agreed === true,
    signatureImage: typeof source.signatureImage === 'string' ? source.signatureImage.trim() : '',
  } satisfies SignInput

  if (!value.fullName) return { ok: false, error: 'Enter your full name.' }
  if (!value.practiceName) return { ok: false, error: 'Enter your practice name.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return { ok: false, error: 'Enter a valid email address.' }
  if (value.phone.replace(/\D/g, '').length < 7) return { ok: false, error: 'Enter your phone number.' }
  if (!value.address) return { ok: false, error: 'Enter your practice address.' }
  if (!value.city) return { ok: false, error: 'Enter your city.' }
  if (!value.signedName) return { ok: false, error: 'Type your full name to sign.' }
  if (!signatureMatchesName(value.signedName, value.fullName)) {
    return { ok: false, error: 'Your typed signature must match your full name.' }
  }
  if (!value.agreed) return { ok: false, error: 'Check "I agree" to sign the agreement.' }
  if (value.signatureImage) {
    if (!value.signatureImage.startsWith('data:image/png;base64,')) return { ok: false, error: 'The drawn signature could not be read. Clear it and try again.' }
    if (value.signatureImage.length > MAX_SIGNATURE_CHARS) return { ok: false, error: 'The drawn signature is too large. Clear it and try again.' }
  }
  return {
    ok: true,
    value: {
      ...value,
      commitmentMonths: commitmentMonthsFor(plan),
      signatureMethod: value.signatureImage ? 'drawn' : 'typed',
    },
  }
}
