import type { LeadFollowupConfig } from './config'
import { isClosedOutcome, isOpenFollowupOutcome } from './outcomes.ts'

export type LeadNotificationSnapshot = {
  id: string
  kind: string
  status: string
  attempt: number
  created_at?: string | null
}

export type LeadRequestSnapshot = {
  id: string
  status: string
  contact_outcome: string | null
  created_at: string
  withdrawn_at?: string | null
  will_call_deadline?: string | null
  acknowledged_at?: string | null
  outcome_detail?: string | null
  escalated_to_admin_at?: string | null
  reminder_count?: number | null
  last_reminder_at?: string | null
  patient_email?: string | null
  patient_phone?: string | null
  patient_sms_consent?: boolean | null
  patient_checkin_sent_at?: string | null
  patient_checkin_response?: string | null
}

export type NextLeadAction =
  | { type: 'retry'; notificationId: string; kind: string }
  | { type: 'doctor_reminder_1' }
  | { type: 'doctor_reminder_2' }
  | { type: 'doctor_reminder_daily' }
  | { type: 'doctor_voicemail_nudge' }
  | { type: 'doctor_patient_not_yet' }
  | { type: 'admin_escalation' }
  | { type: 'admin_unresolved' }
  | { type: 'patient_checkin' }
  | { type: 'none'; reason: string }

/** Failed rows the cron retries before it sends the next new kind. */
const RETRY_KINDS = new Set([
  'doctor_initial',
  'admin_copy',
  'admin_escalation',
  'admin_alert',
  'admin_unresolved',
  'admin_no_email',
])

const DONE_STATUSES = new Set(['sent', 'delivered', 'opened', 'clicked'])

function succeeded(notifications: LeadNotificationSnapshot[], kind: string): boolean {
  return notifications.some((row) => row.kind === kind && DONE_STATUSES.has(row.status))
}

function exhausted(notifications: LeadNotificationSnapshot[], kind: string): boolean {
  return !succeeded(notifications, kind)
    && notifications.some((row) => row.kind === kind && row.status === 'failed' && row.attempt >= 5)
}

function pickRetry(notifications: LeadNotificationSnapshot[]): LeadNotificationSnapshot | null {
  const failed = notifications.filter((row) =>
    RETRY_KINDS.has(row.kind) && row.status === 'failed' && row.attempt < 5,
  )
  return failed[0] || null
}

function ageHours(createdAt: string, now: Date): number {
  const created = new Date(createdAt).getTime()
  if (Number.isNaN(created)) return 0
  return (now.getTime() - created) / 3_600_000
}

function hoursSince(iso: string | null | undefined, now: Date): number {
  if (!iso) return Number.POSITIVE_INFINITY
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return Number.POSITIVE_INFINITY
  return (now.getTime() - time) / 3_600_000
}

function lastSentAt(notifications: LeadNotificationSnapshot[], kind: string): string | null {
  const rows = notifications
    .filter((row) => row.kind === kind && DONE_STATUSES.has(row.status) && row.created_at)
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
  return rows.length ? rows[rows.length - 1].created_at || null : null
}

function sentCount(notifications: LeadNotificationSnapshot[], kind: string): number {
  return notifications.filter((row) => row.kind === kind && DONE_STATUSES.has(row.status)).length
}

function checkinDue(
  request: LeadRequestSnapshot,
  notifications: LeadNotificationSnapshot[],
  config: LeadFollowupConfig,
  now: Date,
): boolean {
  const canEmail = Boolean(request.patient_email)
  const canText = Boolean(request.patient_sms_consent && request.patient_phone)
  if (!canEmail && !canText) return false
  if (request.patient_checkin_sent_at) return false
  if (request.patient_checkin_response) return false
  if (succeeded(notifications, 'patient_checkin')) return false
  if (exhausted(notifications, 'patient_checkin')) return false

  if (ageHours(request.created_at, now) >= config.patient_checkin_hours) return true

  const detail = request.outcome_detail
  const reachedAttempt = detail === 'called'
    || detail === 'voicemail'
    || detail === 'booked'
    || detail === 'will_call'
    || request.contact_outcome === 'patient_contacted_confirmed'
    || request.contact_outcome === 'will_call_today'
  if (reachedAttempt && request.acknowledged_at) {
    const sinceAck = hoursSince(request.acknowledged_at, now)
    if (sinceAck >= 24) return true
  }
  return false
}

function voicemailOpen(request: LeadRequestSnapshot): boolean {
  return isOpenFollowupOutcome(request.contact_outcome, request.outcome_detail)
}

/**
 * The single next thing to do for one lead.
 * Reminders wait for quiet hours. The initial-email retry and admin escalation do not.
 * One step at a time: a 48h-old lead with reminder_count 0 gets reminder 1, not the escalation.
 */
export function nextLeadAction(
  request: LeadRequestSnapshot,
  notifications: LeadNotificationSnapshot[],
  config: LeadFollowupConfig,
  now: Date,
  ctx: { inQuietHours: boolean },
): NextLeadAction {
  if (request.status === 'spam' || request.status === 'withdrawn' || request.withdrawn_at) {
    return { type: 'none', reason: request.status === 'spam' ? 'spam' : 'withdrawn' }
  }

  const doctorClosed = isClosedOutcome(request)
  const openVoicemail = !doctorClosed && voicemailOpen(request)

  if (request.patient_checkin_response === 'not_yet' && !doctorClosed) {
    if (!succeeded(notifications, 'doctor_patient_not_yet') && !exhausted(notifications, 'doctor_patient_not_yet')) {
      if (ctx.inQuietHours) return { type: 'none', reason: 'quiet_hours' }
      return { type: 'doctor_patient_not_yet' }
    }
  }

  if (!doctorClosed && openVoicemail) {
    const retry = pickRetry(notifications)
    if (retry) return { type: 'retry', notificationId: retry.id, kind: retry.kind }

    const deadline = request.will_call_deadline
    const waitingOnPromise = Boolean(deadline && new Date(deadline).getTime() > now.getTime())
    if (waitingOnPromise) {
      if (checkinDue(request, notifications, config, now)) return { type: 'patient_checkin' }
      return { type: 'none', reason: 'will_call_today' }
    }

    if (checkinDue(request, notifications, config, now)) {
      return { type: 'patient_checkin' }
    }

    const nudges = sentCount(notifications, 'doctor_voicemail_nudge')
    const lastNudge = lastSentAt(notifications, 'doctor_voicemail_nudge')
    if (nudges < config.voicemail_nudge_days) {
      if (lastNudge && hoursSince(lastNudge, now) < config.daily_reminder_hours) {
        return { type: 'none', reason: 'not_due' }
      }
      if (ctx.inQuietHours) return { type: 'none', reason: 'quiet_hours' }
      return { type: 'doctor_voicemail_nudge' }
    }

    if (!succeeded(notifications, 'admin_unresolved') && !exhausted(notifications, 'admin_unresolved')) {
      return { type: 'admin_unresolved' }
    }
  } else if (!doctorClosed) {
    const retry = pickRetry(notifications)
    if (retry) return { type: 'retry', notificationId: retry.id, kind: retry.kind }

    const count = request.reminder_count ?? 0
    const age = ageHours(request.created_at, now)

    const reminder1Open = count < 1
      && !succeeded(notifications, 'doctor_reminder_1')
      && !exhausted(notifications, 'doctor_reminder_1')
    if (reminder1Open) {
      if (age < config.reminder_1_hours) return { type: 'none', reason: 'not_due' }
      if (ctx.inQuietHours) return { type: 'none', reason: 'quiet_hours' }
      return { type: 'doctor_reminder_1' }
    }

    const reminder2Open = count < 2
      && !succeeded(notifications, 'doctor_reminder_2')
      && !exhausted(notifications, 'doctor_reminder_2')
    if (reminder2Open) {
      if (age < config.reminder_2_hours) return { type: 'none', reason: 'not_due' }
      if (ctx.inQuietHours) return { type: 'none', reason: 'quiet_hours' }
      return { type: 'doctor_reminder_2' }
    }

    const escalationOpen = !request.escalated_to_admin_at
      && !succeeded(notifications, 'admin_escalation')
      && !exhausted(notifications, 'admin_escalation')
    if (escalationOpen) {
      if (age < config.admin_escalation_hours) return { type: 'none', reason: 'not_due' }
      return { type: 'admin_escalation' }
    }

    if (checkinDue(request, notifications, config, now)) {
      return { type: 'patient_checkin' }
    }

    const underCap = age < config.reminder_cap_days * 24
    if (underCap) {
      const last = request.last_reminder_at || lastSentAt(notifications, 'doctor_reminder_daily') || lastSentAt(notifications, 'doctor_reminder_2')
      if (hoursSince(last, now) >= config.daily_reminder_hours) {
        if (ctx.inQuietHours) return { type: 'none', reason: 'quiet_hours' }
        return { type: 'doctor_reminder_daily' }
      }
    }
  }

  if (checkinDue(request, notifications, config, now)) {
    return { type: 'patient_checkin' }
  }

  if (!request.patient_email && !(request.patient_sms_consent && request.patient_phone) && !request.patient_checkin_sent_at) {
    const age = ageHours(request.created_at, now)
    const checkinWindow = age >= config.patient_checkin_hours
      || (!!request.acknowledged_at && hoursSince(request.acknowledged_at, now) >= 24)
    if (checkinWindow && (doctorClosed || request.escalated_to_admin_at || succeeded(notifications, 'admin_escalation'))) {
      return { type: 'none', reason: 'no_patient_email' }
    }
  }

  if (doctorClosed) return { type: 'none', reason: 'acknowledged' }
  return { type: 'none', reason: 'not_due' }
}

export type AttentionInput = {
  needsAdminAttention: boolean
  status: string
  contactOutcome: string | null
  outcomeDetail?: string | null
  ageHours: number
  willCallDeadline?: string | null
  checkinResponse?: string | null
  doctorRecipientCount: number
  hasFailedOrBouncedSend: boolean
  now?: Date
}

/** Same rule the admin "Needs attention" tab and the sidebar badge use. */
export function requestNeedsAttention(input: AttentionInput): boolean {
  if (input.status === 'withdrawn' || input.status === 'spam') return false
  if (input.needsAdminAttention) return true
  if (input.checkinResponse === 'not_yet') return true
  if (input.hasFailedOrBouncedSend) return true
  if (input.doctorRecipientCount === 0 && input.status === 'new' && input.contactOutcome !== 'patient_contacted_confirmed') {
    return true
  }
  const open = input.status === 'new' && input.contactOutcome !== 'patient_contacted_confirmed'
  if (!open) return false
  if (isOpenFollowupOutcome(input.contactOutcome, input.outcomeDetail) && input.willCallDeadline) {
    const deadline = new Date(input.willCallDeadline).getTime()
    const now = (input.now || new Date()).getTime()
    return deadline <= now
  }
  return input.ageHours >= 2
}
