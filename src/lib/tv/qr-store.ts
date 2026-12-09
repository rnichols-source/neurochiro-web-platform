import 'server-only'

import { randomInt } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase-admin'
import { isMissingRelation } from '@/lib/missing-table'
import { parseExtra } from './intake-extra.ts'
import { generateCode, QR_SLIDES, QR_UTM_SOURCE, slideFor, type DeviceKind, type QrTargetKind, type ScanRow } from './qr.ts'
import type { TvSubscription } from './store.ts'
import type { OfficeLinks } from './qr.ts'

// The generated Supabase types do not know these tables until the migration is applied.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (): any => createAdminClient() as any

export type QrCode = {
  id: string
  code: string
  subscriptionId: string | null
  doctorId: string | null
  officeCode: string
  slideKey: string
  targetKind: QrTargetKind
  targetPath: string | null
  capture: boolean
  active: boolean
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromRow(row: any): QrCode {
  return {
    id: row.id,
    code: row.code,
    subscriptionId: row.subscription_id ?? null,
    doctorId: row.doctor_id ?? null,
    officeCode: row.office_code,
    slideKey: row.slide_key,
    targetKind: row.target_kind,
    targetPath: row.target_path ?? null,
    capture: Boolean(row.capture),
    active: row.active !== false,
  }
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)
}

/** A short, readable label for attribution. Practice name first, then the doctor's slug, then the row id. */
export function officeCodeFor(row: TvSubscription, doctorSlug: string | null): string {
  const base = slugify(row.practiceName || '') || slugify(doctorSlug || '') || `office-${row.id.slice(0, 6)}`
  const padded = base.length >= 3 ? base : `${base}-tv`
  return `${padded}-${row.id.slice(0, 4)}`.slice(0, 40)
}

export async function doctorSlug(doctorId: string | null): Promise<string | null> {
  if (!doctorId) return null
  const { data } = await db().from('doctors').select('slug').eq('id', doctorId).maybeSingle()
  return typeof data?.slug === 'string' && data.slug ? data.slug : null
}

/** The links an office gave at intake, for QR destinations. Empty when nothing is saved yet. Never throws. */
export async function officeLinksFor(subscriptionId: string | null): Promise<OfficeLinks> {
  if (!subscriptionId) return {}
  try {
    const { data } = await db().from('tv_subscriptions').select('website, intake_extra').eq('id', subscriptionId).maybeSingle()
    if (!data) return {}
    const extra = data.intake_extra ? parseExtra(data.intake_extra) : null
    return { website: data.website ?? null, bookingUrl: extra?.bookingUrl ?? null, googleReviewUrl: extra?.googleReviewUrl ?? null, instagramUrl: extra?.instagramUrl ?? null, facebookUrl: extra?.facebookUrl ?? null }
  } catch {
    return {}
  }
}

export async function codeByValue(code: string): Promise<QrCode | null> {
  const { data, error } = await db().from('tv_qr_codes').select('*').eq('code', code).maybeSingle()
  if (error || !data) return null
  return fromRow(data)
}

export async function codesForOffice(subscriptionId: string): Promise<QrCode[]> {
  const { data, error } = await db().from('tv_qr_codes').select('*').eq('subscription_id', subscriptionId).order('created_at', { ascending: true })
  return error ? [] : (data || []).map(fromRow)
}

/**
 * Makes sure an office has a code for every slide key. Existing codes are kept, so a printed or rendered QR never
 * changes. Returns every code the office now has.
 */
export async function mintOfficeCodes(row: TvSubscription, slideKeys: string[] = QR_SLIDES.map((slide) => slide.key)): Promise<QrCode[]> {
  const slug = await doctorSlug(row.doctorId)
  const officeCode = officeCodeFor(row, slug)
  const existing = await codesForOffice(row.id)
  const have = new Set(existing.map((c) => c.slideKey))
  for (const key of slideKeys) {
    if (have.has(key)) continue
    const slide = slideFor(key)
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const { error } = await db().from('tv_qr_codes').insert({
        code: generateCode(randomInt),
        subscription_id: row.id,
        doctor_id: row.doctorId,
        office_code: officeCode,
        slide_key: key,
        target_kind: slide.kind,
        target_path: slide.kind === 'path' ? slide.path ?? null : null,
        capture: Boolean(slide.capture),
      })
      if (!error) break
      if (error.code !== '23505') break // only a code collision is worth another try
      if (String(error.message || '').includes('tv_qr_codes_office_slide')) break // another request made this one
    }
  }
  return codesForOffice(row.id)
}

export async function recordScan(code: QrCode, scan: { visitorHash: string | null; device: DeviceKind; isBot: boolean }): Promise<void> {
  const { error } = await db().from('tv_qr_scans').insert({
    code_id: code.id,
    subscription_id: code.subscriptionId,
    slide_key: code.slideKey,
    visitor_hash: scan.visitorHash,
    device: scan.device,
    is_bot: scan.isBot,
  })
  if (error) console.error('[neurochiro-tv] scan not logged', error.code || 'error')
}

const PAGE = 1000

/** Scans for one office in [fromIso, toIso). Pages through the results. */
export async function scansForOffice(subscriptionId: string, fromIso: string, toIso: string): Promise<ScanRow[]> {
  const out: ScanRow[] = []
  for (let offset = 0; offset < 20000; offset += PAGE) {
    const { data, error } = await db()
      .from('tv_qr_scans')
      .select('slide_key, visitor_hash, scanned_at, is_bot')
      .eq('subscription_id', subscriptionId)
      .gte('scanned_at', fromIso)
      .lt('scanned_at', toIso)
      .order('scanned_at', { ascending: true })
      .range(offset, offset + PAGE - 1)
    if (error || !data) break
    for (const r of data) out.push({ slideKey: r.slide_key, visitorHash: r.visitor_hash || '', scannedAt: r.scanned_at, isBot: Boolean(r.is_bot) })
    if (data.length < PAGE) break
  }
  return out
}

export type OfficeLeadCount = { total: number; bySlide: Record<string, number> }

/** Patient notes that arrived through a TV scan, from the normal contact request pipeline. Spam is not counted. */
export async function tvLeadsForDoctor(doctorId: string | null, fromIso: string, toIso: string): Promise<OfficeLeadCount> {
  const empty: OfficeLeadCount = { total: 0, bySlide: {} }
  if (!doctorId) return empty
  const { data, error } = await db()
    .from('contact_requests')
    .select('utm_campaign, status')
    .eq('doctor_id', doctorId)
    .eq('utm_source', QR_UTM_SOURCE)
    .gte('created_at', fromIso)
    .lt('created_at', toIso)
    .limit(5000)
  if (error || !data) return empty
  const out: OfficeLeadCount = { total: 0, bySlide: {} }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const row of data as any[]) {
    if (row.status === 'spam' || row.status === 'withdrawn') continue
    out.total += 1
    const key = row.utm_campaign || 'unknown'
    out.bySlide[key] = (out.bySlide[key] || 0) + 1
  }
  return out
}

export type NetworkScanTotals = { perOffice: Map<string, { scans: number; visitors: number }>; tablesMissing: boolean }

/** Scans per office for the admin page. Counts non-bot scans in [fromIso, toIso). */
export async function scanTotalsByOffice(fromIso: string, toIso: string): Promise<NetworkScanTotals> {
  const perOffice = new Map<string, { scans: number; visitors: number }>()
  const seen = new Set<string>()
  for (let offset = 0; offset < 50000; offset += PAGE) {
    const { data, error } = await db()
      .from('tv_qr_scans')
      .select('subscription_id, slide_key, visitor_hash, scanned_at')
      .eq('is_bot', false)
      .gte('scanned_at', fromIso)
      .lt('scanned_at', toIso)
      .order('id', { ascending: true })
      .range(offset, offset + PAGE - 1)
    if (error) return { perOffice, tablesMissing: isMissingRelation(error) }
    if (!data) break
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const r of data as any[]) {
      const id = r.subscription_id || 'network'
      const entry = perOffice.get(id) || { scans: 0, visitors: 0 }
      entry.scans += 1
      const key = `${id}|${r.slide_key}|${String(r.scanned_at).slice(0, 10)}|${r.visitor_hash || ''}`
      if (!seen.has(key)) {
        seen.add(key)
        entry.visitors += 1
      }
      perOffice.set(id, entry)
    }
    if (data.length < PAGE) break
  }
  return { perOffice, tablesMissing: false }
}

/** Marks a month's report as built. Returns true only for the caller that claimed it. */
export async function claimImpactReport(subscriptionId: string, month: string, totals: { scans: number; visitors: number; leads: number }): Promise<boolean> {
  const { data, error } = await db()
    .from('tv_impact_reports')
    .insert({ subscription_id: subscriptionId, month, scans: totals.scans, visitors: totals.visitors, leads: totals.leads })
    .select('id')
  return !error && Array.isArray(data) && data.length > 0
}

export async function markImpactReportSent(subscriptionId: string, month: string): Promise<void> {
  await db().from('tv_impact_reports').update({ sent_at: new Date().toISOString() }).eq('subscription_id', subscriptionId).eq('month', month)
}

export async function releaseImpactReport(subscriptionId: string, month: string): Promise<void> {
  await db().from('tv_impact_reports').delete().eq('subscription_id', subscriptionId).eq('month', month).is('sent_at', null)
}
