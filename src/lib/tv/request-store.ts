import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { isMissingRelation } from '@/lib/missing-table'
import type { TvRequestKind, TvRequestPlan, TvRequestStatus } from './requests.ts'
import { TV_LOGO_BUCKET } from './store.ts'

export type TvSlideRequest = {
  id: string
  tvSubscriptionId: string
  kind: TvRequestKind
  title: string
  whenText: string | null
  whereText: string | null
  details: string | null
  cta: string | null
  startDate: string | null
  endDate: string | null
  photoPath: string | null
  cycleMonth: string
  goLiveDate: string
  included: boolean
  status: TvRequestStatus
  adminNote: string | null
  createdAt: string
}

// The generated Supabase types do not know this table until the migration is applied.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = (): any => (createAdminClient() as any).from('tv_slide_requests')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromRow(row: any): TvSlideRequest {
  return {
    id: row.id,
    tvSubscriptionId: row.tv_subscription_id,
    kind: row.kind,
    title: row.title,
    whenText: row.when_text ?? null,
    whereText: row.where_text ?? null,
    details: row.details ?? null,
    cta: row.cta ?? null,
    startDate: row.start_date ?? null,
    endDate: row.end_date ?? null,
    photoPath: row.photo_path ?? null,
    cycleMonth: row.cycle_month,
    goLiveDate: row.go_live_date,
    included: Boolean(row.included),
    status: row.status,
    adminNote: row.admin_note ?? null,
    createdAt: row.created_at,
  }
}

export async function countRequestsForCycle(subscriptionRowId: string, cycle: string): Promise<number> {
  const { count, error } = await table()
    .select('id', { count: 'exact', head: true })
    .eq('tv_subscription_id', subscriptionRowId)
    .eq('cycle_month', cycle)
    .neq('status', 'declined')
  return error ? 0 : Number(count || 0)
}

export async function countActivePromos(subscriptionRowId: string, today: string): Promise<number> {
  const { count, error } = await table()
    .select('id', { count: 'exact', head: true })
    .eq('tv_subscription_id', subscriptionRowId)
    .eq('kind', 'promo')
    .in('status', ['submitted', 'approved', 'live'])
    .gte('end_date', today)
  return error ? 0 : Number(count || 0)
}

export type NewTvRequest = {
  tvSubscriptionId: string
  plan: TvRequestPlan
  title: string
  whenText: string | null
  whereText: string | null
  details: string | null
  cta: string | null
  photoPath: string | null
  included: boolean
}

export async function insertRequest(input: NewTvRequest): Promise<TvSlideRequest | null> {
  const { data, error } = await table()
    .insert({
      tv_subscription_id: input.tvSubscriptionId,
      kind: input.plan.kind,
      title: input.title,
      when_text: input.whenText,
      where_text: input.whereText,
      details: input.details,
      cta: input.cta,
      start_date: input.plan.startDate,
      end_date: input.plan.endDate,
      photo_path: input.photoPath,
      cycle_month: input.plan.cycleMonth,
      go_live_date: input.plan.goLiveDate,
      included: input.included,
    })
    .select('*')
    .single()
  if (error || !data) return null
  return fromRow(data)
}

export async function requestsForSubscription(subscriptionRowId: string, limit = 12): Promise<TvSlideRequest[]> {
  const { data, error } = await table().select('*').eq('tv_subscription_id', subscriptionRowId).order('created_at', { ascending: false }).limit(limit)
  return error ? [] : (data || []).map(fromRow)
}

export async function listOpenRequests(limit = 200): Promise<{ rows: TvSlideRequest[]; tablesMissing: boolean }> {
  const { data, error } = await table()
    .select('*')
    .in('status', ['submitted', 'approved', 'needs_changes', 'live'])
    .order('go_live_date', { ascending: true })
    .limit(limit)
  if (error) return { rows: [], tablesMissing: isMissingRelation(error) }
  return { rows: (data || []).map(fromRow), tablesMissing: false }
}

export async function setRequestStatus(id: string, status: TvRequestStatus, adminNote: string | null): Promise<TvSlideRequest | null> {
  const { data, error } = await table()
    .update({ status, admin_note: adminNote, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()
  if (error || !data) return null
  return fromRow(data)
}

/** Marks promos whose end date has passed as expired. Returns how many changed. */
export async function expireEndedPromos(today: string): Promise<number> {
  const { data, error } = await table()
    .update({ status: 'expired', updated_at: new Date().toISOString() })
    .in('status', ['approved', 'live'])
    .lt('end_date', today)
    .select('id')
  return error ? 0 : (data || []).length
}

export async function uploadRequestPhoto(subscriptionRowId: string, file: File): Promise<{ path: string } | { error: string }> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp']
  if (!allowed.includes(file.type)) return { error: 'Photos must be PNG, JPG or WebP.' }
  if (file.size > 3 * 1024 * 1024) return { error: 'Photos must be 3 MB or smaller.' }
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg')
  const path = `${subscriptionRowId}/requests/photo-${Date.now()}.${ext}`
  const bytes = new Uint8Array(await file.arrayBuffer())
  const uploaded = await createAdminClient().storage.from(TV_LOGO_BUCKET).upload(path, bytes, { contentType: file.type, upsert: false })
  if (uploaded.error) return { error: 'The photo did not upload. Try again or reply to your welcome email with it.' }
  return { path }
}
