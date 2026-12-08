import { COMMITMENT_MONTHS, agreementPlainText, type AgreementPlan } from './text.ts'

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
  website: string
  instagram: string
  licenseNumber: string
  licenseStates: string
}

export type SignInput = AgreementFields & {
  plan: AgreementPlan
  signedName: string
  agreed: boolean
  esignConsent: boolean
  initialRenewal: boolean
  initialLikeness: boolean
  initialLiability: boolean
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
  website: '',
  instagram: '',
  licenseNumber: '',
  licenseStates: '',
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

/**
 * Canonical text of the signed record: the agreement words plus every field the
 * member filled in. SHA-256 of this string is stored and printed on the certificate.
 */
export function signedRecordPlainText(input: {
  agreementText?: string
  value: CleanSignInput
  signedAt: string
  ip?: string | null
  userAgent?: string | null
}): string {
  const v = input.value
  const lines = [
    input.agreementText ?? agreementPlainText(),
    '--- signed record ---',
    `fullName: ${v.fullName}`,
    `credentials: ${v.credentials}`,
    `practiceName: ${v.practiceName}`,
    `email: ${v.email}`,
    `phone: ${v.phone}`,
    `address: ${v.address}`,
    `city: ${v.city}`,
    `state: ${v.state}`,
    `postalCode: ${v.postalCode}`,
    `country: ${v.country}`,
    `website: ${v.website}`,
    `instagram: ${v.instagram}`,
    `licenseNumber: ${v.licenseNumber}`,
    `licenseStates: ${v.licenseStates}`,
    `plan: ${v.plan}`,
    `signedName: ${v.signedName}`,
    `signatureMethod: ${v.signatureMethod}`,
    `agreed: ${v.agreed}`,
    `esignConsent: ${v.esignConsent}`,
    `initialRenewal: ${v.initialRenewal}`,
    `initialLikeness: ${v.initialLikeness}`,
    `initialLiability: ${v.initialLiability}`,
    `signedAt: ${input.signedAt}`,
    `ip: ${input.ip || ''}`,
    `userAgent: ${input.userAgent || ''}`,
  ]
  return lines.join('\n')
}

export function validateSignInput(raw: unknown): { ok: true; value: CleanSignInput } | { ok: false; error: string } {
  const source = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const plan = source.plan === 'annual' ? 'annual' : source.plan === 'monthly' ? 'monthly' : null
  if (!plan) return { ok: false, error: 'Choose monthly or annual.' }
  const value: SignInput = {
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
    website: text(source.website, 200),
    instagram: text(source.instagram, 80),
    licenseNumber: text(source.licenseNumber, 80),
    licenseStates: text(source.licenseStates, 80),
    plan,
    signedName: text(source.signedName, 120),
    agreed: source.agreed === true,
    esignConsent: source.esignConsent === true,
    initialRenewal: source.initialRenewal === true,
    initialLikeness: source.initialLikeness === true,
    initialLiability: source.initialLiability === true,
    signatureImage: typeof source.signatureImage === 'string' ? source.signatureImage.trim() : '',
  }

  if (!value.fullName) return { ok: false, error: 'Enter your full name.' }
  if (!value.practiceName) return { ok: false, error: 'Enter your practice name.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return { ok: false, error: 'Enter a valid email address.' }
  if (value.phone.replace(/\D/g, '').length < 7) return { ok: false, error: 'Enter your phone number.' }
  if (!value.address) return { ok: false, error: 'Enter your practice address.' }
  if (!value.city) return { ok: false, error: 'Enter your city.' }
  if (!value.initialRenewal || !value.initialLikeness || !value.initialLiability) {
    return { ok: false, error: 'Check all three acknowledgment boxes.' }
  }
  if (!value.agreed) return { ok: false, error: 'Check "I agree" to accept the agreement.' }
  if (!value.esignConsent) return { ok: false, error: 'Check "I consent to sign electronically" to sign.' }
  if (!value.signedName) return { ok: false, error: 'Type your full name to sign.' }
  if (!signatureMatchesName(value.signedName, value.fullName)) {
    return { ok: false, error: 'Your typed signature must match your full name.' }
  }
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
