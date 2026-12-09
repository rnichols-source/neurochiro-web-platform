import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { isMissingRelation } from '@/lib/missing-table'
import { isTier, type TvTier } from './plans.ts'

export type TvWaitlistRow = {
  id: string
  email: string
  name: string | null
  practice: string | null
  tierInterest: TvTier | null
  isMember: boolean
  createdAt: string
  notifiedAt: string | null
}

export type WaitlistInput = {
  email: string
  name?: string | null
  practice?: string | null
  tierInterest?: string | null
  isMember: boolean
}

function table() {
  // Admin client is untyped for this new table until the generated Database types include it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (createAdminClient() as any).from('tv_waitlist')
}

function cleanText(value: unknown, max = 120): string | null {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
  if (!text) return null
  return text.slice(0, max)
}

function fromRow(row: Record<string, unknown>): TvWaitlistRow {
  const tier = isTier(row.tier_interest) ? row.tier_interest : null
  return {
    id: String(row.id),
    email: String(row.email),
    name: (row.name as string) || null,
    practice: (row.practice as string) || null,
    tierInterest: tier,
    isMember: Boolean(row.is_member),
    createdAt: String(row.created_at),
    notifiedAt: (row.notified_at as string) || null,
  }
}

/** Insert or keep an existing waitlist row (email is unique). Returns 'missing_table' when the migration has not been applied. */
export async function upsertWaitlist(input: WaitlistInput): Promise<{ row: TvWaitlistRow; created: boolean } | { missingTable: true } | { error: string }> {
  const email = input.email.trim().toLowerCase()
  const payload = {
    email,
    name: cleanText(input.name),
    practice: cleanText(input.practice),
    tier_interest: isTier(input.tierInterest) ? input.tierInterest : null,
    is_member: Boolean(input.isMember),
  }
  try {
    const existing = await table().select('*').ilike('email', email).maybeSingle()
    if (isMissingRelation(existing.error)) return { missingTable: true }
    if (existing.error) return { error: existing.error.message || 'lookup_failed' }
    if (existing.data) return { row: fromRow(existing.data), created: false }
    const inserted = await table().insert(payload).select('*').single()
    if (isMissingRelation(inserted.error)) return { missingTable: true }
    if (inserted.error || !inserted.data) return { error: inserted.error?.message || 'insert_failed' }
    return { row: fromRow(inserted.data), created: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'error'
    if (/does not exist|42P01|PGRST205/i.test(message)) return { missingTable: true }
    return { error: message }
  }
}

export async function listWaitlist(): Promise<{ rows: TvWaitlistRow[]; missingTable: boolean }> {
  try {
    const listed = await table().select('*').order('created_at', { ascending: true })
    if (isMissingRelation(listed.error)) return { rows: [], missingTable: true }
    if (listed.error) return { rows: [], missingTable: false }
    return { rows: (listed.data || []).map(fromRow), missingTable: false }
  } catch {
    return { rows: [], missingTable: true }
  }
}

export async function listUnnotifiedWaitlist(): Promise<{ rows: TvWaitlistRow[]; missingTable: boolean }> {
  const all = await listWaitlist()
  return { ...all, rows: all.rows.filter((r) => !r.notifiedAt) }
}

export async function markWaitlistNotified(ids: string[], at: Date = new Date()): Promise<void> {
  if (ids.length === 0) return
  await table().update({ notified_at: at.toISOString() }).in('id', ids)
}

export function waitlistCsv(rows: TvWaitlistRow[]): string {
  const header = ['email', 'name', 'practice', 'tier_interest', 'is_member', 'created_at', 'notified_at']
  const lines = [header.join(',')]
  for (const row of rows) {
    const cells = [row.email, row.name || '', row.practice || '', row.tierInterest || '', row.isMember ? 'yes' : 'no', row.createdAt, row.notifiedAt || '']
    lines.push(cells.map(csvCell).join(','))
  }
  return lines.join('\n') + '\n'
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}
