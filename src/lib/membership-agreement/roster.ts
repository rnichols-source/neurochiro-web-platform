import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { agreementStatus, requiredFrom, type AgreementStatus } from './status.ts'
import { listRequests, type SigningRequest } from './store.ts'

export type RosterRow = {
  doctorId: string
  name: string
  practiceName: string
  email: string
  paidAt: string | null
  isFounding: boolean
  request: SigningRequest | null
  status: AgreementStatus
}

export type Roster = {
  rows: RosterRow[]
  /** True when the agreement tables are not there yet (migration not applied). */
  tablesMissing: boolean
  truncated: boolean
}

const LIMIT = 1000

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Every paid member with their agreement status. Paid means a payment date or a Stripe subscription. */
export async function loadRoster(now: Date = new Date()): Promise<Roster> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('doctors')
    .select('id, first_name, last_name, clinic_name, email, paid_at, stripe_subscription_id, is_founding_member, is_test')
    .or('paid_at.not.is.null,stripe_subscription_id.not.is.null')
    .order('paid_at', { ascending: false, nullsFirst: false })
    .limit(LIMIT)
  if (error) {
    console.error('[membership-agreement] could not list paid members', error.code || 'error')
    return { rows: [], tablesMissing: false, truncated: false }
  }
  let tablesMissing = false
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const probe = await (admin as any).from('membership_agreement_requests').select('id', { head: true, count: 'exact' }).limit(1)
  if (probe.error) tablesMissing = true
  const requests = tablesMissing ? [] : await listRequests()
  const byDoctor = new Map(requests.filter((r) => r.doctorId).map((r) => [r.doctorId as string, r]))
  const from = requiredFrom()
  const doctors = (data || []) as unknown as Array<Record<string, unknown>>
  const rows: RosterRow[] = doctors
    .filter((d) => d.is_test !== true)
    .map((d) => {
      const request = byDoctor.get(String(d.id)) || null
      const paidAt = text(d.paid_at) || request?.paidAt || null
      return {
        doctorId: String(d.id),
        name: [text(d.first_name), text(d.last_name)].filter(Boolean).join(' ') || text(d.email),
        practiceName: text(d.clinic_name),
        email: text(d.email),
        paidAt,
        isFounding: d.is_founding_member === true,
        request,
        status: agreementStatus({ signedAt: request?.signedAt, sentAt: request?.sentAt, paidAt }, now, from),
      }
    })
  return { rows, tablesMissing, truncated: doctors.length >= LIMIT }
}
