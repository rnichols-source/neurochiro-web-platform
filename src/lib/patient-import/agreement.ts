import { AGREEMENT_BLOCKS, isListBlock, isTableBlock, type AgreementBlock } from './agreement-text.ts'

/** Bump on any wording change. Offices must accept the new version before their next upload. */
export const AGREEMENT_VERSION = 'pmda-v1'
export const CHECKLIST_VERSION = 'pmda-checklist-v1'
export const AGREEMENT_TITLE = 'NeuroChiro Practice Member Data Agreement'
export const NEUROCHIRO_ENTITY = 'Aligned Ventures, LLC d/b/a NeuroChiro'
export const NEUROCHIRO_SIGNER = 'Dr. Raymond Nichols, for Aligned Ventures, LLC'
export const SUPPORT_EMAIL = 'support@neurochiro.co'
export const POSTAL_PLACEHOLDER = '[NeuroChiro mailing address to be added]'

/** Short summary shown above the full text on the signing screen. */
export const AGREEMENT_SUMMARY: string[] = [
  'You send us only patients who are OK being contacted, and only the columns in Section 3.',
  'We use the list for one purpose: inviting those patients to NeuroChiro for your office and linking the ones who accept to you. We never sell it or market other doctors, partners, or products to them.',
  'We protect the data as your HIPAA business associate (Exhibit A) and tell you if it is ever exposed.',
  'Patients decide. Nobody gets an account until they accept, and anyone can opt out or ask us to delete their information.',
  'You are responsible for the accuracy of the list and the permissions it needs, and you cover the cost if that is wrong (Section 10).',
  'South Carolina law applies.',
]

/** The four statements the signer confirms (the "initial" boxes on the paper version). */
export const SIGN_CONFIRMATIONS: { key: string; label: string }[] = [
  { key: 'responsible', label: 'Our office is responsible for the accuracy of every patient file and for having the permissions and text consents it needs (Sections 4 and 5).' },
  { key: 'baa', label: 'I agree to the Business Associate Addendum (Exhibit A).' },
  { key: 'liability', label: 'I have read the Indemnification and Limitation of Liability terms (Sections 10 and 11).' },
  { key: 'authorized', label: 'I am authorized to sign for this office.' },
]

/** Ticked again before every upload. Logged with the batch. */
export const UPLOAD_CHECKLIST: { key: string; label: string }[] = [
  { key: 'own_patients', label: 'Everyone in this file is a current or former patient of our office, and is 18 or older.' },
  { key: 'right_to_share', label: 'Our office has the right to share this information with NeuroChiro and to have NeuroChiro invite these patients for us.' },
  { key: 'no_opt_outs', label: 'Nobody in this file has opted out of contact from our office.' },
  { key: 'sms_consent', label: 'Every "yes" in sms_consent reflects written text consent we can produce on request.' },
  { key: 'only_template', label: 'This file has only the template columns. No health, insurance, birth date, or ID information.' },
]

export type CoveredEntityAnswer = 'yes' | 'no' | 'unsure'

export type SignatureInput = {
  practiceLegalName: string
  signerName: string
  signerTitle: string
  coveredEntity: string
  confirmations: Record<string, boolean>
}

export type CleanSignature = {
  practiceLegalName: string
  signerName: string
  signerTitle: string
  coveredEntity: CoveredEntityAnswer
  confirmations: Record<string, true>
}

function cleanText(value: unknown, max: number): string {
  return String(value ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

export function validateSignature(input: SignatureInput): { ok: true; value: CleanSignature } | { ok: false; error: string } {
  const practiceLegalName = cleanText(input.practiceLegalName, 160)
  const signerName = cleanText(input.signerName, 120)
  const signerTitle = cleanText(input.signerTitle, 80)
  if (practiceLegalName.length < 2) return { ok: false, error: 'Enter the practice legal name.' }
  if (signerName.length < 3 || !signerName.includes(' ')) return { ok: false, error: 'Type your full name to sign.' }
  if (signerTitle.length < 2) return { ok: false, error: 'Enter your title, for example Owner or Office manager.' }
  const ce = String(input.coveredEntity || '')
  if (ce !== 'yes' && ce !== 'no' && ce !== 'unsure') return { ok: false, error: 'Tell us whether your office is a HIPAA covered entity.' }
  const confirmations: Record<string, true> = {}
  for (const item of SIGN_CONFIRMATIONS) {
    if (input.confirmations?.[item.key] !== true) return { ok: false, error: 'Tick every box to sign.' }
    confirmations[item.key] = true
  }
  return { ok: true, value: { practiceLegalName, signerName, signerTitle, coveredEntity: ce, confirmations } }
}

export function validateChecklist(input: Record<string, unknown> | null | undefined): { ok: true; value: Record<string, true> } | { ok: false; error: string } {
  const value: Record<string, true> = {}
  for (const item of UPLOAD_CHECKLIST) {
    if (input?.[item.key] !== true) return { ok: false, error: 'Tick all five boxes before you upload.' }
    value[item.key] = true
  }
  return { ok: true, value }
}

export function resolveAgreementBlocks(postalAddress: string | null | undefined): AgreementBlock[] {
  const address = cleanText(postalAddress, 200) || POSTAL_PLACEHOLDER
  const fill = (s: string) => s.replace(/\{\{POSTAL_ADDRESS\}\}/g, address)
  return AGREEMENT_BLOCKS.map((block) => {
    if (isTableBlock(block)) return { kind: 'table', value: block.value.map((row) => row.map(fill)) } as AgreementBlock
    if (isListBlock(block)) return { kind: block.kind, value: block.value.map(fill) } as AgreementBlock
    return { kind: block.kind, value: fill(block.value) } as AgreementBlock
  })
}

/** Canonical plain text used for the fingerprint. Same text the signer saw. */
export function agreementPlainText(blocks: AgreementBlock[]): string {
  const lines: string[] = [`${AGREEMENT_TITLE} (${AGREEMENT_VERSION})`]
  for (const block of blocks) {
    if (isTableBlock(block)) lines.push(...block.value.map((row) => row.join(' | ')))
    else if (isListBlock(block)) lines.push(...block.value)
    else lines.push(block.value)
  }
  return lines.map((line) => line.replace(/\*\*/g, '').trim()).filter(Boolean).join('\n')
}

/** True when the office has no acceptance on file for the current version. */
export function needsAcceptance(latestAcceptedVersion: string | null | undefined): boolean {
  return latestAcceptedVersion !== AGREEMENT_VERSION
}
