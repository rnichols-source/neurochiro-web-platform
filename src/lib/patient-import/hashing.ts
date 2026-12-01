import { createHash } from 'node:crypto'
import { agreementPlainText, resolveAgreementBlocks } from './agreement.ts'

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

/** Fingerprint of the exact text the signer saw. */
export function agreementFingerprint(postalAddress: string | null | undefined): { text: string; hash: string } {
  const text = agreementPlainText(resolveAgreementBlocks(postalAddress))
  return { text, hash: sha256Hex(text) }
}

/** One-way key so an opted-out person is never re-invited, without keeping their email or phone. */
export function suppressionKey(kind: 'email' | 'phone', value: string): string {
  const normalized = kind === 'email' ? value.trim().toLowerCase() : value.replace(/\D/g, '')
  return createHash('sha256').update(`${kind}:${normalized}`, 'utf8').digest('hex')
}
