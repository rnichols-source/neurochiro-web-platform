import { isHiddenSpamLead } from '../leads/spam.ts'
import { inHalfOpenRange, type ReportMonth } from './month.ts'

export type ClickCounts = { phone: number; website: number; booking: number; contact: number }

export type RequestFunnel = {
  requests: number
  contacted: number
  booked: number
  startedCare: number
}

export type ContactRow = {
  id: string
  created_at?: string | null
  status?: string | null
  admin_note?: string | null
  contact_outcome?: string | null
  outcome_detail?: string | null
}

export type PipelineRow = {
  source_id: string
  stage?: string | null
}

export type EventRow = {
  doctor_id?: string | null
  event_type?: string | null
  created_at?: string | null
}

const CONTACTED_STAGES = new Set(['contacted', 'scheduled', 'started_care'])
const BOOKED_STAGES = new Set(['scheduled', 'started_care'])

export function emptyClicks(): ClickCounts {
  return { phone: 0, website: 0, booking: 0, contact: 0 }
}

export function emptyFunnel(): RequestFunnel {
  return { requests: 0, contacted: 0, booked: 0, startedCare: 0 }
}

export function clickTotal(counts: ClickCounts): number {
  return counts.phone + counts.website + counts.booking + counts.contact
}

export function addClick(counts: ClickCounts, eventType: string | null | undefined): void {
  if (eventType === 'phone_tap') counts.phone += 1
  else if (eventType === 'website_click') counts.website += 1
  else if (eventType === 'booking_click') counts.booking += 1
  else if (eventType === 'contact_click') counts.contact += 1
}

function stageOf(row: ContactRow, pipeline: Map<string, string>): string {
  const saved = pipeline.get(row.id)
  if (saved) return saved
  if (row.outcome_detail === 'booked') return 'scheduled'
  if (row.contact_outcome === 'patient_contacted_confirmed') return 'contacted'
  if (row.outcome_detail === 'not_a_fit' || row.contact_outcome === 'not_a_fit') return 'not_a_fit'
  if (row.outcome_detail === 'unreachable' || row.contact_outcome === 'doctor_unreachable') return 'no_answer'
  return 'requested'
}

export function funnelFor(
  rows: ContactRow[],
  pipelineRows: PipelineRow[],
  window?: { start: Date; end: Date } | null,
): RequestFunnel {
  const pipeline = new Map(pipelineRows.map((row) => [row.source_id, row.stage || 'requested']))
  const funnel = emptyFunnel()
  for (const row of rows) {
    if (isHiddenSpamLead(row)) continue
    if (row.status === 'withdrawn') continue
    if (window && !inHalfOpenRange(row.created_at, window.start, window.end)) continue
    funnel.requests += 1
    const stage = stageOf(row, pipeline)
    if (CONTACTED_STAGES.has(stage) || row.contact_outcome === 'patient_contacted_confirmed' || row.outcome_detail === 'called' || row.outcome_detail === 'booked') {
      funnel.contacted += 1
    }
    if (BOOKED_STAGES.has(stage) || row.outcome_detail === 'booked') funnel.booked += 1
    if (stage === 'started_care') funnel.startedCare += 1
  }
  return funnel
}

export function monthClicks(events: EventRow[], doctorId: string, month: ReportMonth): ClickCounts {
  const counts = emptyClicks()
  for (const event of events) {
    if (event.doctor_id !== doctorId) continue
    if (!inHalfOpenRange(event.created_at, month.start, month.end)) continue
    addClick(counts, event.event_type)
  }
  return counts
}

export function monthViews(events: EventRow[], doctorId: string, month: ReportMonth): number {
  let views = 0
  for (const event of events) {
    if (event.doctor_id !== doctorId) continue
    if (event.event_type !== 'profile_view') continue
    if (!inHalfOpenRange(event.created_at, month.start, month.end)) continue
    views += 1
  }
  return views
}
