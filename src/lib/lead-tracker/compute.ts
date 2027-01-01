import { haversineDistance } from '../geo.ts'
import { easternMidnight, inHalfOpenRange, previousEasternMonth } from '../growth-report/month.ts'
import { isHiddenSpamLead } from '../leads/spam.ts'
import { isOpenFollowupOutcome } from '../leads/outcomes.ts'

export type TrackerDoctor = {
  id: string
  name: string
  city: string
  state: string
  tier: string
  isTest: boolean
  lat: number | null
  lng: number | null
}

export type TrackerRequest = {
  id: string
  doctor_id: string
  created_at: string
  status?: string | null
  admin_note?: string | null
  acknowledged_at?: string | null
  contact_outcome?: string | null
  outcome_detail?: string | null
  email?: string | null
  phone?: string | null
}

export type TrackerPipeline = {
  source_id: string
  stage?: string | null
}

export type DeliveryRow = {
  contact_request_id?: string | null
  kind?: string | null
  channel?: string | null
  status?: string | null
}

export type DemandPoint = {
  id: string
  source: 'instagram_waitlist' | 'demand_mention'
  city: string
  state: string
  zip: string
  lat: number | null
  lng: number | null
  at: string
  unmatched: boolean
}

export type DoctorLeadRow = {
  doctorId: string
  name: string
  city: string
  state: string
  tier: string
  thisMonth: number
  lastMonth: number
  last90: number
  allTime: number
  delivered: number
  acknowledged: number
  contacted: number
  booked: number
  startedCare: number
  lastLeadAt: string | null
  medianResponseHours: number | null
  openStalled: number
  doctorReported: number
  totalFromNeuroChiro: number
}

export type ReportedReferral = {
  id: string
  doctor_id: string
  doctorName: string
  patient_label: string | null
  channel: string
  status: string
  reported_at: string
  reported_by: string
  note: string | null
}

export type MonthTrend = {
  month: string
  requests: number
  contacted: number
  booked: number
  startedCare: number
}

const DONE = new Set(['sent', 'delivered', 'opened', 'clicked'])
const CONTACTED = new Set(['contacted', 'scheduled', 'started_care'])
const BOOKED = new Set(['scheduled', 'started_care'])

export function isRealPatientRequest(row: TrackerRequest, testDoctorIds: Set<string>): boolean {
  if (testDoctorIds.has(row.doctor_id)) return false
  if (isHiddenSpamLead(row)) return false
  if ((row.status || '').toLowerCase() === 'withdrawn') return false
  return true
}

export function median(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid]
  return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10
}

function stageOf(row: TrackerRequest, pipeline: Map<string, string>): string {
  const saved = pipeline.get(row.id)
  if (saved) return saved
  if (row.outcome_detail === 'booked') return 'scheduled'
  if (row.contact_outcome === 'patient_contacted_confirmed') return 'contacted'
  if (row.outcome_detail === 'unreachable' || row.contact_outcome === 'doctor_unreachable') return 'no_answer'
  return 'requested'
}

function deliveredIds(notifications: DeliveryRow[], texts: DeliveryRow[]): Set<string> {
  const ids = new Set<string>()
  for (const row of notifications) {
    if (!row.contact_request_id) continue
    if (row.kind !== 'doctor_initial' && row.kind !== 'doctor_new_lead') continue
    if (!DONE.has(row.status || '')) continue
    ids.add(row.contact_request_id)
  }
  for (const row of texts) {
    if (!row.contact_request_id) continue
    if (row.kind !== 'doctor_new_lead') continue
    if ((row.status || '') !== 'sent') continue
    ids.add(row.contact_request_id)
  }
  return ids
}

function currentEasternMonth(now: Date): { start: Date; end: Date } {
  const prev = previousEasternMonth(now)
  const start = prev.end
  const nextMonth = prev.month === 12 ? 1 : prev.month + 1
  const nextYear = prev.month === 12 ? prev.year + 1 : prev.year
  const endMonth = nextMonth === 12 ? 1 : nextMonth + 1
  const endYear = nextMonth === 12 ? nextYear + 1 : nextYear
  return { start, end: easternMidnight(endYear, endMonth, 1) }
}

export function buildDoctorLeadRows(input: {
  doctors: TrackerDoctor[]
  requests: TrackerRequest[]
  pipeline: TrackerPipeline[]
  notifications: DeliveryRow[]
  texts: DeliveryRow[]
  reported?: { doctor_id: string }[]
  now?: Date
}): DoctorLeadRow[] {
  const now = input.now || new Date()
  const thisMonth = currentEasternMonth(now)
  const lastMonth = previousEasternMonth(now)
  const since90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
  const testIds = new Set(input.doctors.filter((doctor) => doctor.isTest).map((doctor) => doctor.id))
  const pipeline = new Map(input.pipeline.map((row) => [row.source_id, row.stage || 'requested']))
  const delivered = deliveredIds(input.notifications, input.texts)
  const reportedByDoctor = new Map<string, number>()
  for (const row of input.reported || []) {
    reportedByDoctor.set(row.doctor_id, (reportedByDoctor.get(row.doctor_id) || 0) + 1)
  }
  const byDoctor = new Map<string, TrackerRequest[]>()
  for (const row of input.requests) {
    if (!isRealPatientRequest(row, testIds)) continue
    const list = byDoctor.get(row.doctor_id) || []
    list.push(row)
    byDoctor.set(row.doctor_id, list)
  }

  return input.doctors
    .filter((doctor) => !doctor.isTest)
    .map((doctor) => {
      const rows = byDoctor.get(doctor.id) || []
      const responseHours: number[] = []
      let deliveredCount = 0
      let acknowledged = 0
      let contacted = 0
      let booked = 0
      let startedCare = 0
      let openStalled = 0
      let lastLeadAt: string | null = null
      let thisMonthCount = 0
      let lastMonthCount = 0
      let last90 = 0
      for (const row of rows) {
        if (inHalfOpenRange(row.created_at, thisMonth.start, thisMonth.end)) thisMonthCount += 1
        if (inHalfOpenRange(row.created_at, lastMonth.start, lastMonth.end)) lastMonthCount += 1
        if (new Date(row.created_at).getTime() >= since90.getTime()) last90 += 1
        if (!lastLeadAt || row.created_at > lastLeadAt) lastLeadAt = row.created_at
        if (delivered.has(row.id)) deliveredCount += 1
        if (row.acknowledged_at) {
          acknowledged += 1
          const hours = (new Date(row.acknowledged_at).getTime() - new Date(row.created_at).getTime()) / 3_600_000
          if (Number.isFinite(hours) && hours >= 0) responseHours.push(hours)
        }
        const stage = stageOf(row, pipeline)
        if (CONTACTED.has(stage) || row.contact_outcome === 'patient_contacted_confirmed' || row.outcome_detail === 'called' || row.outcome_detail === 'booked') contacted += 1
        if (BOOKED.has(stage) || row.outcome_detail === 'booked') booked += 1
        if (stage === 'started_care') startedCare += 1
        const open = (row.status || 'new') === 'new' && row.contact_outcome !== 'patient_contacted_confirmed'
        if (open || isOpenFollowupOutcome(row.contact_outcome, row.outcome_detail)) openStalled += 1
      }
      return {
        doctorId: doctor.id,
        name: doctor.name,
        city: doctor.city,
        state: doctor.state,
        tier: doctor.tier || 'unknown',
        thisMonth: thisMonthCount,
        lastMonth: lastMonthCount,
        last90,
        allTime: rows.length,
        delivered: deliveredCount,
        acknowledged,
        contacted,
        booked,
        startedCare,
        lastLeadAt,
        medianResponseHours: median(responseHours),
        openStalled,
        doctorReported: reportedByDoctor.get(doctor.id) || 0,
        totalFromNeuroChiro: rows.length + (reportedByDoctor.get(doctor.id) || 0),
      }
    })
    .sort((a, b) => b.allTime - a.allTime || a.name.localeCompare(b.name))
}

export function networkTotals(rows: DoctorLeadRow[]) {
  return rows.reduce(
    (sum, row) => ({
      doctors: sum.doctors + 1,
      doctorsWithLeads: sum.doctorsWithLeads + (row.allTime > 0 ? 1 : 0),
      thisMonth: sum.thisMonth + row.thisMonth,
      lastMonth: sum.lastMonth + row.lastMonth,
      last90: sum.last90 + row.last90,
      allTime: sum.allTime + row.allTime,
      delivered: sum.delivered + row.delivered,
      acknowledged: sum.acknowledged + row.acknowledged,
      contacted: sum.contacted + row.contacted,
      booked: sum.booked + row.booked,
      startedCare: sum.startedCare + row.startedCare,
      openStalled: sum.openStalled + row.openStalled,
      doctorReported: sum.doctorReported + row.doctorReported,
      totalFromNeuroChiro: sum.totalFromNeuroChiro + row.totalFromNeuroChiro,
    }),
    { doctors: 0, doctorsWithLeads: 0, thisMonth: 0, lastMonth: 0, last90: 0, allTime: 0, delivered: 0, acknowledged: 0, contacted: 0, booked: 0, startedCare: 0, openStalled: 0, doctorReported: 0, totalFromNeuroChiro: 0 },
  )
}

export function monthTrend(requests: TrackerRequest[], pipelineRows: TrackerPipeline[], testDoctorIds: Set<string>): MonthTrend[] {
  const pipeline = new Map(pipelineRows.map((row) => [row.source_id, row.stage || 'requested']))
  const buckets = new Map<string, MonthTrend>()
  for (const row of requests) {
    if (!isRealPatientRequest(row, testDoctorIds)) continue
    const month = row.created_at.slice(0, 7)
    const bucket = buckets.get(month) || { month, requests: 0, contacted: 0, booked: 0, startedCare: 0 }
    bucket.requests += 1
    const stage = stageOf(row, pipeline)
    if (CONTACTED.has(stage) || row.contact_outcome === 'patient_contacted_confirmed') bucket.contacted += 1
    if (BOOKED.has(stage) || row.outcome_detail === 'booked') bucket.booked += 1
    if (stage === 'started_care') bucket.startedCare += 1
    buckets.set(month, bucket)
  }
  return [...buckets.values()].sort((a, b) => a.month.localeCompare(b.month))
}

export function countNear(points: DemandPoint[], lat: number, lng: number, miles: number, since?: Date | null): {
  total: number
  unmatched: number
  waitlist: number
  mentions: number
} {
  let total = 0
  let unmatched = 0
  let waitlist = 0
  let mentions = 0
  for (const point of points) {
    if (point.lat == null || point.lng == null) continue
    if (since && new Date(point.at).getTime() < since.getTime()) continue
    if (haversineDistance(lat, lng, point.lat, point.lng) > miles) continue
    total += 1
    if (point.unmatched) unmatched += 1
    if (point.source === 'instagram_waitlist') waitlist += 1
    if (point.source === 'demand_mention') mentions += 1
  }
  return { total, unmatched, waitlist, mentions }
}

export function topUnmatchedAreas(points: DemandPoint[], since: Date, limit = 8): { area: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const point of points) {
    if (!point.unmatched) continue
    if (new Date(point.at).getTime() < since.getTime()) continue
    const area = [point.city, point.state].filter(Boolean).join(', ') || 'Unknown area'
    counts.set(area, (counts.get(area) || 0) + 1)
  }
  return [...counts.entries()]
    .map(([area, count]) => ({ area, count }))
    .sort((a, b) => b.count - a.count || a.area.localeCompare(b.area))
    .slice(0, limit)
}

export function doctorsCsv(rows: DoctorLeadRow[]): string {
  const header = ['Doctor', 'City', 'State', 'Plan', 'This month', 'Last month', 'Last 90 days', 'NeuroChiro requests', 'Doctor-reported patients', 'Total patients from NeuroChiro', 'Delivered', 'Acknowledged', 'Contacted', 'Booked', 'Started care', 'Last lead', 'Median response hours', 'Open or stalled']
  const lines = [header.join(',')]
  for (const row of rows) {
    lines.push([
      row.name, row.city, row.state, row.tier, row.thisMonth, row.lastMonth, row.last90, row.allTime,
      row.doctorReported, row.totalFromNeuroChiro,
      row.delivered, row.acknowledged, row.contacted, row.booked, row.startedCare,
      row.lastLeadAt || '', row.medianResponseHours ?? '', row.openStalled,
    ].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
  }
  return lines.join('\n')
}
