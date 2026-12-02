/** Pure status rules for the admin agreements list. */

/** Members who paid before this moment joined before the agreement existed (founding terms). Not chased. */
export const DEFAULT_REQUIRED_FROM = '2026-12-02T05:00:00.000Z'

/** Flag unsigned members after this many days. Flags only. Nothing is emailed automatically. */
export const REMINDER_DAYS = [3, 7] as const
export type ReminderDay = (typeof REMINDER_DAYS)[number]

export type AgreementStatusInput = {
  signedAt: string | null | undefined
  sentAt: string | null | undefined
  paidAt: string | null | undefined
}

export type AgreementStatus = {
  label: 'Signed' | 'Not signed'
  signed: boolean
  /** False for members who paid before the agreement started. */
  required: boolean
  /** Whole days since the link was sent, or since payment when it was never sent. Null when signed or unknown. */
  waitingDays: number | null
  neverSent: boolean
  /** 3 or 7 when the member is overdue, else null. */
  reminder: ReminderDay | null
}

const DAY_MS = 24 * 60 * 60 * 1000

function time(value: string | null | undefined): number | null {
  if (!value) return null
  const ms = new Date(value).getTime()
  return Number.isNaN(ms) ? null : ms
}

export function requiredFrom(env: Record<string, string | undefined> = process.env): string {
  const raw = (env.MEMBERSHIP_AGREEMENT_REQUIRED_FROM || '').trim()
  return time(raw) === null ? DEFAULT_REQUIRED_FROM : new Date(raw).toISOString()
}

export function agreementStatus(input: AgreementStatusInput, now: Date = new Date(), from: string = DEFAULT_REQUIRED_FROM): AgreementStatus {
  const signed = time(input.signedAt) !== null
  const paid = time(input.paidAt)
  const required = paid === null ? true : paid >= (time(from) ?? 0)
  if (signed) return { label: 'Signed', signed: true, required, waitingDays: null, neverSent: false, reminder: null }
  const sent = time(input.sentAt)
  const start = sent ?? paid
  const waitingDays = start === null ? null : Math.max(0, Math.floor((now.getTime() - start) / DAY_MS))
  let reminder: ReminderDay | null = null
  if (required && waitingDays !== null) {
    for (const day of REMINDER_DAYS) if (waitingDays >= day) reminder = day
  }
  return { label: 'Not signed', signed: false, required, waitingDays, neverSent: sent === null, reminder }
}

export type AgreementFilter = 'all' | 'unsigned' | 'signed' | 'overdue'

export function parseFilter(value: unknown): AgreementFilter {
  return value === 'unsigned' || value === 'signed' || value === 'overdue' ? value : 'all'
}

export function matchesFilter(status: AgreementStatus, filter: AgreementFilter): boolean {
  if (filter === 'signed') return status.signed
  if (filter === 'unsigned') return !status.signed
  if (filter === 'overdue') return status.reminder !== null
  return true
}
