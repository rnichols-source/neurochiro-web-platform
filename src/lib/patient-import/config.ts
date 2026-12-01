/** Master switch. Off until the attorney signs off, BAAs are signed, and the migration is applied. */
export function patientImportEnabled(): boolean {
  return process.env.PATIENT_IMPORT_ENABLED === 'true'
}

/** CAN-SPAM postal address for invitation footers and the agreement. Required before signing opens. */
export function neurochiroPostalAddress(): string | null {
  const v = (process.env.NEUROCHIRO_POSTAL_ADDRESS || '').trim()
  return v || null
}

/** Sender for general (non-PHI) mail. The verified sending domain today is neurochirodirectory.com. */
export function generalFromAddress(): string {
  return process.env.PATIENT_IMPORT_FROM || 'NeuroChiro <support@neurochirodirectory.com>'
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

export type ReadyState = { ready: true } | { ready: false; reason: string }

export function signingReady(): ReadyState {
  if (!patientImportEnabled()) return { ready: false, reason: 'Patient import opens after our legal review is finished. You can read the agreement now.' }
  if (!neurochiroPostalAddress()) return { ready: false, reason: 'Patient import is almost ready. We are adding one last detail to the agreement.' }
  return { ready: true }
}
