export type AckAction = 'called' | 'voicemail' | 'booked' | 'unreachable' | 'will_call' | 'not_a_fit'

const ACTIONS = new Set<AckAction>(['called', 'voicemail', 'booked', 'unreachable', 'will_call', 'not_a_fit'])

export function isAckAction(value: unknown): value is AckAction {
  return typeof value === 'string' && ACTIONS.has(value as AckAction)
}

/** Outcomes that mean the office still has not reached the patient. */
export function isOpenFollowupOutcome(outcome: string | null | undefined, detail: string | null | undefined): boolean {
  if (outcome === 'will_call_today') return true
  return detail === 'voicemail' || detail === 'will_call'
}

/** Outcomes that stop doctor reminders. */
export function isClosedOutcome(input: {
  status?: string | null
  contact_outcome?: string | null
  outcome_detail?: string | null
}): boolean {
  if (input.status === 'acknowledged' || input.status === 'doctor_unreachable') return true
  if (input.contact_outcome === 'patient_contacted_confirmed' || input.contact_outcome === 'doctor_unreachable') return true
  if (input.contact_outcome === 'not_a_fit' || input.outcome_detail === 'not_a_fit') return true
  return false
}

/** Map a confirm-button or dashboard stage onto contact_requests columns. */
export function outcomePatch(action: AckAction, via: string, acknowledgedAt: string | null): Record<string, unknown> {
  const now = new Date().toISOString()
  const ackAt = acknowledgedAt || now
  if (action === 'called' || action === 'booked') {
    return {
      acknowledged_at: ackAt,
      acknowledged_via: via,
      contact_outcome: 'patient_contacted_confirmed',
      status: 'acknowledged',
      outcome_detail: action,
      will_call_deadline: null,
    }
  }
  if (action === 'voicemail' || action === 'will_call') {
    return {
      acknowledged_at: ackAt,
      acknowledged_via: via,
      contact_outcome: 'will_call_today',
      status: 'new',
      will_call_deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      outcome_detail: action === 'voicemail' ? 'voicemail' : 'will_call',
    }
  }
  if (action === 'not_a_fit') {
    return {
      acknowledged_at: ackAt,
      acknowledged_via: via,
      contact_outcome: 'not_a_fit',
      status: 'acknowledged',
      outcome_detail: 'not_a_fit',
      will_call_deadline: null,
    }
  }
  return {
    acknowledged_at: ackAt,
    acknowledged_via: via,
    contact_outcome: 'doctor_unreachable',
    status: 'doctor_unreachable',
    outcome_detail: 'unreachable',
    needs_admin_attention: true,
    attention_reason: 'doctor marked patient unreachable',
    will_call_deadline: null,
  }
}

export function stageToAckAction(stage: string): AckAction | null {
  if (stage === 'contacted') return 'called'
  if (stage === 'scheduled' || stage === 'converted' || stage === 'started_care') return 'booked'
  if (stage === 'not_a_fit') return 'not_a_fit'
  if (stage === 'no_answer') return 'unreachable'
  return null
}
