/** Defaults chosen Dec 1, 2026. Change only with the agreement text. */
export const MAX_ROWS_PER_FILE = 500
/** First invite on day 0, then two reminders. The last one is no later than day 30. */
export const REMINDER_DAYS = [7, 21] as const
export const MAX_INVITES = 1 + REMINDER_DAYS.length
/** Unclaimed records are deleted this many days after the first invite (or upload, if never invited). */
export const PURGE_UNCLAIMED_DAYS = 90
/** Records whose office agreement ended, or that were asked to be deleted, are gone within this window. */
export const DELETE_WITHIN_DAYS = 30
/** Text window in the recipient's local time (24h clock). */
export const TEXT_START_HOUR = 8
export const TEXT_END_HOUR = 20

const DAY = 24 * 60 * 60 * 1000

export type RecordStatus = 'pending' | 'invited' | 'activated' | 'opted_out' | 'declined' | 'removed'

export type InviteState = {
  status: RecordStatus
  invites_sent: number
  first_invited_at: string | null
  created_at: string
}

export type InviteStep = 'invite' | 'reminder_1' | 'reminder_2'

/** What to send next for one record, or null if nothing is due. */
export function nextInviteStep(record: InviteState, now: Date): InviteStep | null {
  if (record.status !== 'pending' && record.status !== 'invited') return null
  const sent = Math.max(0, Math.floor(record.invites_sent || 0))
  if (sent === 0) return 'invite'
  if (sent >= MAX_INVITES || !record.first_invited_at) return null
  const first = Date.parse(record.first_invited_at)
  if (!Number.isFinite(first)) return null
  const dueDay = REMINDER_DAYS[sent - 1]
  if (now.getTime() - first < dueDay * DAY) return null
  return sent === 1 ? 'reminder_1' : 'reminder_2'
}

/** Unclaimed records are deleted 90 days after the first invite. */
export function shouldPurgeUnclaimed(record: InviteState, now: Date): boolean {
  if (record.status === 'activated') return false
  const start = Date.parse(record.first_invited_at || record.created_at)
  if (!Number.isFinite(start)) return false
  return now.getTime() - start >= PURGE_UNCLAIMED_DAYS * DAY
}

/** Hour (0-23) in a time zone. Falls back to America/New_York. */
export function localHour(now: Date, timeZone: string | null | undefined): number {
  const zone = timeZone || 'America/New_York'
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', hourCycle: 'h23' }).formatToParts(now)
    return Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24
  } catch {
    return localHour(now, 'America/New_York')
  }
}

export function insideTextWindow(now: Date, timeZone: string | null | undefined): boolean {
  const hour = localHour(now, timeZone)
  return hour >= TEXT_START_HOUR && hour < TEXT_END_HOUR
}

/** A text goes out only when the office certified written consent with a date and there is a mobile number. */
export function textAllowed(record: { sms_consent: boolean; sms_consent_date: string | null; mobile_phone: string | null }): boolean {
  return Boolean(record.sms_consent && record.sms_consent_date && record.mobile_phone)
}

export type ImportAccess = {
  /** True for an office's staff login, false for the doctor who owns the listing. */
  staff: boolean
  /** Practice permissions from the team logins work (GB-51). Unused until that ships. */
  permissions?: string[] | null
}

/** Permission key the team logins work (GB-51) adds for this feature. */
export const PATIENT_IMPORT_PERMISSION = 'patient_import'

/**
 * Who may sign the agreement and upload patient files.
 * TODO(GB-51): when practice roles ship, return access.permissions?.includes(PATIENT_IMPORT_PERMISSION)
 * for uploads, and keep signing limited to the owner role. Until then: owner only.
 */
export function mayManagePatientImport(access: ImportAccess | null | undefined): boolean {
  if (!access) return false
  return access.staff === false
}

/** Signing the agreement binds the office, so it stays with the owner even after GB-51. */
export function maySignAgreement(access: ImportAccess | null | undefined): boolean {
  if (!access) return false
  return access.staff === false
}
