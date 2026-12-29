import 'server-only'
import { createAdminClient } from '@/lib/supabase-admin'
import { asLooseDb, asRow, asRows } from '@/lib/synapse/loose-db'
import { categoryLabel } from '@/lib/synapse/categories'
import {
  isPartnerDeliverableKind,
  isPartnerEventKind,
  missingRelation,
  type PartnerCard,
  type PartnerDeliverableView,
  type PartnerEventView,
} from './member-flow'

type VendorRow = {
  id: string
  slug: string | null
  name: string
  short_description: string | null
  categories: string[] | null
  logo_url: string | null
  is_active: boolean | null
  website_url: string | null
  full_description: string | null
  profile_views: number | null
  website_clicks: number | null
  discount_clicks: number | null
  partner_plan: string | null
  partner_plan_status: string | null
  tracking_slug: string | null
  contact_email: string | null
  email: string | null
}

type PerkRow = {
  id: string
  vendor_id: string
  title: string
  description: string | null
  code: string | null
  redeem_url: string | null
  active: boolean | null
  audience: string | null
}

type EventRow = {
  id: string
  vendor_id: string | null
  kind: string
  title: string
  description: string | null
  starts_at: string | null
  join_url: string | null
  replay_url: string | null
  asset_url: string | null
  published: boolean | null
}

type DeliverableRow = {
  id: string
  vendor_id: string
  kind: string
  period_label: string
  scheduled_for: string | null
  status: string
  notes: string | null
}

function db() {
  return asLooseDb(createAdminClient())
}

async function perkMap(vendorIds: string[]): Promise<Map<string, PerkRow>> {
  const map = new Map<string, PerkRow>()
  if (vendorIds.length === 0) return map
  const result = await db()
    .from('vendor_perks')
    .select('id, vendor_id, title, description, code, redeem_url, active, audience')
    .in('vendor_id', vendorIds)
    .eq('active', true)
  for (const perk of asRows<PerkRow>(result.data)) {
    if (perk.audience === 'student') continue
    if (!map.has(perk.vendor_id)) map.set(perk.vendor_id, perk)
  }
  return map
}

export async function listActivePartners(): Promise<{ partners: PartnerCard[]; schemaReady: boolean }> {
  const result = await db()
    .from('vendors')
    .select('id, slug, name, short_description, categories, logo_url, is_active')
    .eq('is_active', true)
    .order('name', { ascending: true })
  if (result.error) return { partners: [], schemaReady: !missingRelation(result.error) }
  const vendors = asRows<VendorRow>(result.data).filter((row) => row.slug)
  const perks = await perkMap(vendors.map((row) => row.id))
  return {
    schemaReady: true,
    partners: vendors.map((row) => ({
      id: row.id,
      slug: row.slug as string,
      name: row.name,
      shortDescription: row.short_description,
      category: row.categories?.[0] ? (categoryLabel(row.categories[0]) || row.categories[0]) : null,
      logoUrl: row.logo_url,
      perkTitle: perks.get(row.id)?.title || null,
      perkId: perks.get(row.id)?.id || null,
    })),
  }
}

export async function loadPartnerBySlug(slug: string): Promise<{
  partner: PartnerCard & {
    fullDescription: string | null
    websiteUrl: string | null
    perkDescription: string | null
    perkCode: string | null
    redeemUrl: string | null
  }
} | null> {
  const result = await db()
    .from('vendors')
    .select('id, slug, name, short_description, full_description, categories, logo_url, website_url, is_active')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()
  const vendor = asRow<VendorRow>(result.data)
  if (!vendor?.slug) return null
  const perks = await perkMap([vendor.id])
  const perk = perks.get(vendor.id)
  return {
    partner: {
      id: vendor.id,
      slug: vendor.slug,
      name: vendor.name,
      shortDescription: vendor.short_description,
      fullDescription: vendor.full_description,
      category: vendor.categories?.[0] ? (categoryLabel(vendor.categories[0]) || vendor.categories[0]) : null,
      logoUrl: vendor.logo_url,
      websiteUrl: vendor.website_url,
      perkTitle: perk?.title || null,
      perkDescription: perk?.description || null,
      perkId: perk?.id || null,
      perkCode: perk?.code || null,
      redeemUrl: perk?.redeem_url || null,
    },
  }
}

function toEventView(row: EventRow, vendors: Map<string, { name: string; slug: string | null }>): PartnerEventView | null {
  if (!isPartnerEventKind(row.kind)) return null
  const vendor = row.vendor_id ? vendors.get(row.vendor_id) : null
  return {
    id: row.id,
    vendorId: row.vendor_id,
    vendorName: vendor?.name || null,
    vendorSlug: vendor?.slug || null,
    kind: row.kind,
    title: row.title,
    description: row.description,
    startsAt: row.starts_at,
    joinUrl: row.join_url,
    replayUrl: row.replay_url,
    assetUrl: row.asset_url,
    published: row.published === true,
  }
}

export async function listPartnerEvents(opts?: { vendorId?: string; publishedOnly?: boolean }): Promise<{ events: PartnerEventView[]; schemaReady: boolean }> {
  let query = db()
    .from('partner_events')
    .select('id, vendor_id, kind, title, description, starts_at, join_url, replay_url, asset_url, published')
    .order('starts_at', { ascending: true })
    .limit(200)
  if (opts?.vendorId) query = query.eq('vendor_id', opts.vendorId)
  if (opts?.publishedOnly) query = query.eq('published', true)
  const result = await query
  if (result.error) return { events: [], schemaReady: !missingRelation(result.error) }
  const rows = asRows<EventRow>(result.data)
  const ids = [...new Set(rows.map((row) => row.vendor_id).filter((id): id is string => Boolean(id)))]
  const vendors = new Map<string, { name: string; slug: string | null }>()
  if (ids.length) {
    const vendorResult = await db().from('vendors').select('id, name, slug').in('id', ids)
    for (const vendor of asRows<{ id: string; name: string; slug: string | null }>(vendorResult.data)) {
      vendors.set(vendor.id, { name: vendor.name, slug: vendor.slug })
    }
  }
  return {
    schemaReady: true,
    events: rows.map((row) => toEventView(row, vendors)).filter((row): row is PartnerEventView => Boolean(row)),
  }
}

export async function listDeliverables(vendorId: string): Promise<{ items: PartnerDeliverableView[]; schemaReady: boolean }> {
  const result = await db()
    .from('partner_deliverables')
    .select('id, vendor_id, kind, period_label, scheduled_for, status, notes')
    .eq('vendor_id', vendorId)
    .order('scheduled_for', { ascending: true })
    .limit(100)
  if (result.error) return { items: [], schemaReady: !missingRelation(result.error) }
  return {
    schemaReady: true,
    items: asRows<DeliverableRow>(result.data)
      .filter((row) => isPartnerDeliverableKind(row.kind))
      .map((row) => ({
        id: row.id,
        kind: row.kind as PartnerDeliverableView['kind'],
        periodLabel: row.period_label,
        scheduledFor: row.scheduled_for,
        status: row.status,
        notes: row.notes,
      })),
  }
}

export async function loadVendorHome(vendorId: string) {
  const vendorResult = await db()
    .from('vendors')
    .select('id, slug, name, short_description, categories, logo_url, is_active, website_url, full_description, profile_views, website_clicks, discount_clicks, partner_plan, partner_plan_status, tracking_slug, contact_email, email')
    .eq('id', vendorId)
    .maybeSingle()
  const vendor = asRow<VendorRow>(vendorResult.data)
  if (!vendor) return null
  const [perks, events, deliverables, requests] = await Promise.all([
    perkMap([vendorId]),
    listPartnerEvents({ vendorId }),
    listDeliverables(vendorId),
    db().from('vendor_info_requests').select('id', { count: 'exact', head: true }).eq('vendor_id', vendorId),
  ])
  const perk = perks.get(vendorId)
  return {
    vendor,
    perk: perk || null,
    events: events.events,
    eventsReady: events.schemaReady,
    deliverables: deliverables.items,
    deliverablesReady: deliverables.schemaReady,
    requestCount: requests.count || 0,
  }
}

export async function listAdminPartners() {
  const result = await db()
    .from('vendors')
    .select('id, slug, name, short_description, categories, is_active, partner_plan, partner_plan_status, contact_email, email, website_url')
    .order('name', { ascending: true })
    .limit(200)
  return asRows<VendorRow>(result.data)
}

export async function listAdminRequests() {
  const result = await db()
    .from('vendor_info_requests')
    .select('id, vendor_id, name, email, clinic, message, share_contact, created_at')
    .order('created_at', { ascending: false })
    .limit(200)
  if (result.error) return { rows: [] as Array<Record<string, unknown>>, schemaReady: !missingRelation(result.error) }
  const rows = asRows<{
    id: string
    vendor_id: string
    name: string
    email: string
    clinic: string | null
    message: string | null
    share_contact: boolean
    created_at: string
  }>(result.data)
  const ids = [...new Set(rows.map((row) => row.vendor_id))]
  const names = new Map<string, string>()
  if (ids.length) {
    const vendors = await db().from('vendors').select('id, name').in('id', ids)
    for (const vendor of asRows<{ id: string; name: string }>(vendors.data)) names.set(vendor.id, vendor.name)
  }
  return {
    schemaReady: true,
    rows: rows.map((row) => ({ ...row, vendorName: names.get(row.vendor_id) || 'Partner' })),
  }
}

export type MonthlyEmailRow = {
  id: string
  subject: string
  preview_text: string | null
  partner_vendor_id: string | null
  partner_headline: string | null
  partner_body: string | null
  community_news: string | null
  spotlight: string | null
  seminars_note: string | null
  status: string
  scheduled_for: string | null
  send_enabled: boolean
  updated_at: string
}

export async function listMonthlyEmailDrafts(): Promise<{ drafts: MonthlyEmailRow[]; schemaReady: boolean }> {
  const result = await db()
    .from('monthly_doctor_emails')
    .select('id, subject, preview_text, partner_vendor_id, partner_headline, partner_body, community_news, spotlight, seminars_note, status, scheduled_for, send_enabled, updated_at')
    .order('updated_at', { ascending: false })
    .limit(50)
  if (result.error) return { drafts: [], schemaReady: !missingRelation(result.error) }
  return { drafts: asRows<MonthlyEmailRow>(result.data), schemaReady: true }
}

export async function loadMonthlyEmailDraft(id: string): Promise<MonthlyEmailRow | null> {
  const result = await db()
    .from('monthly_doctor_emails')
    .select('id, subject, preview_text, partner_vendor_id, partner_headline, partner_body, community_news, spotlight, seminars_note, status, scheduled_for, send_enabled, updated_at')
    .eq('id', id)
    .maybeSingle()
  return asRow<MonthlyEmailRow>(result.data)
}
