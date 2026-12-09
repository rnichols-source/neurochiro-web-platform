import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { goLiveStepAlreadyOk } from './log.ts'
import {
  businessDomain,
  isPublicLive,
  isSameMember,
  memberEmails,
  memberPhoneKeys,
  planExistingMemberStop,
  type ExistingMemberStop,
  type MemberRow,
} from './same-member.ts'

const COLUMNS = 'id, email, first_name, last_name, city, state, user_id, stripe_customer_id, phone, lead_notification_emails, lead_alert_phones, verification_status, is_approved, duplicate_of, is_test'
const BASIC = 'id, email, first_name, last_name, city, state, user_id, stripe_customer_id, phone, verification_status, is_approved'

function db() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- same untyped admin client as the other go-live modules
  return createAdminClient() as any
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function list(value: unknown): string[] {
  return Array.isArray(value) ? value.map(text).filter(Boolean) : []
}

function likeSafe(value: string): string {
  return value.replace(/[%_,()]/g, '')
}

export function memberRowFrom(row: Record<string, unknown>): MemberRow {
  return {
    id: text(row.id),
    email: text(row.email) || null,
    emails: list(row.lead_notification_emails),
    firstName: text(row.first_name) || null,
    lastName: text(row.last_name) || null,
    city: text(row.city) || null,
    state: text(row.state) || null,
    userId: text(row.user_id) || null,
    stripeCustomerId: text(row.stripe_customer_id) || null,
    phones: [text(row.phone), ...list(row.lead_alert_phones)].filter(Boolean),
    verificationStatus: text(row.verification_status) || null,
    isApproved: row.is_approved === true,
    duplicateOf: text(row.duplicate_of) || null,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- PostgREST builder chain
async function rows(apply: (query: any) => Promise<{ data?: Record<string, unknown>[] | null; error?: unknown }>): Promise<Record<string, unknown>[]> {
  try {
    const result = await apply(db().from('doctors').select(COLUMNS))
    if (!result?.error) return result?.data || []
    const fallback = await apply(db().from('doctors').select(BASIC))
    return fallback?.error ? [] : fallback?.data || []
  } catch {
    return []
  }
}

/** Other doctor rows that look like the same member as `target`. Test rows are ignored. */
export async function findSameMemberRows(target: MemberRow): Promise<MemberRow[]> {
  const found = new Map<string, Record<string, unknown>>()
  const keep = (data: Record<string, unknown>[]) => {
    for (const row of data) {
      const id = text(row.id)
      if (id && id !== target.id && row.is_test !== true) found.set(id, row)
    }
  }
  for (const email of memberEmails(target)) {
    keep(await rows((query) => query.ilike('email', likeSafe(email)).limit(10)))
    keep(await rows((query) => query.contains('lead_notification_emails', [email]).limit(10)))
    const domain = businessDomain(email)
    if (domain) keep(await rows((query) => query.ilike('email', `%@${likeSafe(domain)}`).limit(25)))
  }
  if (target.userId) keep(await rows((query) => query.eq('user_id', target.userId).limit(10)))
  if (target.stripeCustomerId) keep(await rows((query) => query.eq('stripe_customer_id', target.stripeCustomerId).limit(10)))
  for (const key of memberPhoneKeys(target)) {
    keep(await rows((query) => query.contains('lead_alert_phones', [`+1${key}`]).limit(10)))
    keep(await rows((query) => query.ilike('phone', `%${key.slice(-4)}%`).limit(25)))
  }
  const first = likeSafe(text(target.firstName))
  if (first) {
    if (target.state) keep(await rows((query) => query.ilike('first_name', first).ilike('state', likeSafe(target.state || '')).limit(25)))
    if (target.city) keep(await rows((query) => query.ilike('first_name', first).ilike('city', likeSafe(target.city || '')).limit(25)))
  }
  const matches = [...found.values()].map(memberRowFrom).filter((row) => isSameMember(target, row))
  for (const row of matches) {
    row.welcomeOk = isPublicLive(row) ? row.welcomeOk : await goLiveStepAlreadyOk(row.id, 'welcome')
  }
  return matches
}

/**
 * Guard for automatic go-live (Stripe webhook and reconciliation).
 * Returns stop=true when this doctor row must not get a new-member go-live.
 * A lookup error never stops a run on its own; it falls back to the old behavior.
 */
export async function existingMemberStop(doctorId: string, options: { renewal?: boolean } = {}): Promise<ExistingMemberStop> {
  try {
    const { data } = await db().from('doctors').select(COLUMNS).eq('id', doctorId).maybeSingle()
    if (!data) return { stop: false }
    const target = memberRowFrom(data as Record<string, unknown>)
    target.welcomeOk = await goLiveStepAlreadyOk(doctorId, 'welcome')
    const others = await findSameMemberRows(target)
    return planExistingMemberStop({ target, others, renewal: options.renewal })
  } catch (error) {
    console.error('[go-live] existing member check failed', error instanceof Error ? error.name : 'error')
    return { stop: false }
  }
}

/** The publicly live row for the same member, if `doctorId` itself is not live. */
export async function liveTwinFor(doctorId: string): Promise<string | null> {
  try {
    const { data } = await db().from('doctors').select(COLUMNS).eq('id', doctorId).maybeSingle()
    if (!data) return null
    const target = memberRowFrom(data as Record<string, unknown>)
    if (isPublicLive(target)) return null
    const twin = (await findSameMemberRows(target)).find((row) => isPublicLive(row))
    return twin?.id || null
  } catch {
    return null
  }
}
