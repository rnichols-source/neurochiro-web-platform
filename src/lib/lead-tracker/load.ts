import 'server-only'
import { haversineDistance } from '@/lib/geo'
import { createAdminClient, fetchAllRows } from '@/lib/supabase-admin'
import {
  buildDoctorLeadRows,
  countNear,
  monthTrend,
  networkTotals,
  topUnmatchedAreas,
  type DemandPoint,
  type DoctorLeadRow,
  type MonthTrend,
  type ReportedReferral,
  type TrackerDoctor,
} from './compute'

export type LeadTrackerData = {
  doctors: DoctorLeadRow[]
  totals: ReturnType<typeof networkTotals>
  trend: MonthTrend[]
  demandPoints: DemandPoint[]
  topUnmatched: { area: string; count: number }[]
  sources: { label: string; count: number; note: string }[]
  reported: ReportedReferral[]
}

function doctorName(row: { first_name?: string | null; last_name?: string | null; clinic_name?: string | null }): string {
  const person = `Dr. ${row.first_name || ''} ${row.last_name || ''}`.trim()
  return person === 'Dr.' ? (row.clinic_name || 'Doctor') : person
}

export async function loadLeadTracker(now = new Date()): Promise<LeadTrackerData> {
  const admin = createAdminClient()
  const [doctorRows, requestRows, pipelineRows, notificationRows, textRows, waitlistRows, mentionRows, reportedRows] = await Promise.all([
    fetchAllRows(admin, 'doctors', 'id, first_name, last_name, clinic_name, city, state, membership_tier, is_test, latitude, longitude, user_id, verification_status'),
    fetchAllRows(admin, 'contact_requests', 'id, doctor_id, created_at, status, admin_note, acknowledged_at, contact_outcome, outcome_detail, email, phone'),
    fetchAllRows(admin, 'doctor_request_pipeline', 'source_id, stage', (q) => q.eq('source', 'contact_request'), 'updated_at'),
    fetchAllRows(admin, 'lead_notifications', 'contact_request_id, kind, channel, status'),
    fetchAllRows(admin, 'sms_log', 'contact_request_id, kind, status'),
    fetchAllRows(admin, 'ig_waitlist', 'id, city, state, zip, latitude, longitude, requested_at, created_at, status, flagged_business'),
    fetchAllRows(admin, 'demand_mentions', 'id, city, state, lat, lng, created_at, mentioned_on, nearest_doctor_id, nearest_distance_mi'),
    fetchAllRows(admin, 'doctor_reported_referrals', 'id, doctor_id, patient_label, channel, status, reported_at, reported_by, note', undefined, 'reported_at').catch(() => []),
  ])

  const doctors: TrackerDoctor[] = (doctorRows || [])
    .filter((row: any) => row.user_id && row.verification_status !== 'hidden')
    .map((row: any) => ({
      id: row.id,
      name: doctorName(row),
      city: row.city || '',
      state: row.state || '',
      tier: row.membership_tier || 'unknown',
      isTest: row.is_test === true,
      lat: row.latitude == null ? null : Number(row.latitude),
      lng: row.longitude == null ? null : Number(row.longitude),
    }))

  const testIds = new Set(doctors.filter((doctor) => doctor.isTest).map((doctor) => doctor.id))
  const leadRows = buildDoctorLeadRows({
    doctors,
    requests: requestRows || [],
    pipeline: pipelineRows || [],
    notifications: notificationRows || [],
    texts: (textRows || []).map((row: any) => ({ ...row, channel: 'sms' })),
    reported: reportedRows || [],
    now,
  })

  const demandPoints: DemandPoint[] = []
  for (const row of waitlistRows || []) {
    if (row.flagged_business) continue
    demandPoints.push({
      id: row.id,
      source: 'instagram_waitlist',
      city: row.city || '',
      state: row.state || '',
      zip: row.zip || '',
      lat: row.latitude == null ? null : Number(row.latitude),
      lng: row.longitude == null ? null : Number(row.longitude),
      at: row.requested_at || row.created_at,
      unmatched: (row.status || 'waiting') === 'waiting',
    })
  }
  for (const row of mentionRows || []) {
    const distance = row.nearest_distance_mi == null ? null : Number(row.nearest_distance_mi)
    demandPoints.push({
      id: row.id,
      source: 'demand_mention',
      city: row.city || '',
      state: row.state || '',
      zip: '',
      lat: row.lat == null ? null : Number(row.lat),
      lng: row.lng == null ? null : Number(row.lng),
      at: row.created_at || row.mentioned_on,
      unmatched: !row.nearest_doctor_id || (distance != null && distance > 30),
    })
  }

  const since90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
  return {
    doctors: leadRows,
    totals: networkTotals(leadRows),
    trend: monthTrend(requestRows || [], pipelineRows || [], testIds),
    demandPoints,
    topUnmatched: topUnmatchedAreas(demandPoints, since90, 10),
    sources: [
      { label: 'Patient requests', count: leadRows.reduce((sum, row) => sum + row.allTime, 0), note: 'Real contact requests. Spam, withdrawn, and test doctors are left out.' },
      { label: 'Instagram waitlist', count: demandPoints.filter((point) => point.source === 'instagram_waitlist').length, note: 'People who asked for a chiropractor on Instagram and are still waiting.' },
      { label: 'Demand mentions', count: demandPoints.filter((point) => point.source === 'demand_mention').length, note: 'Instagram and DM mentions with a city. Unmatched means no member doctor within 30 miles.' },
      { label: 'Doctor-reported patients', count: (reportedRows || []).length, note: 'Patients doctors told us found them through NeuroChiro but contacted the office directly. These are not NeuroChiro request-form leads.' },
    ],
    reported: (reportedRows || []).map((row: any) => ({
      id: row.id,
      doctor_id: row.doctor_id,
      doctorName: doctors.find((doctor) => doctor.id === row.doctor_id)?.name || 'Doctor',
      patient_label: row.patient_label || null,
      channel: row.channel,
      status: row.status,
      reported_at: row.reported_at,
      reported_by: row.reported_by,
      note: row.note || null,
    })),
  }
}

export async function lookupAreaDemand(query: string, now = new Date()): Promise<{
  label: string
  within15: ReturnType<typeof countNear>
  within30: ReturnType<typeof countNear>
  doctorsWithin30: number
  recruitingLine: string
} | { error: string }> {
  const admin = createAdminClient() as any
  const raw = query.trim()
  if (!raw) return { error: 'Enter a ZIP code or city.' }
  const data = await loadLeadTracker(now)
  let lat: number | null = null
  let lng: number | null = null
  let label = raw

  const zip = raw.match(/\b\d{5}\b/)?.[0]
  if (zip) {
    const found = await admin.from('zip_codes').select('city, state, lat, lng').eq('zip', zip).eq('country', 'US').maybeSingle()
    if (!found.data) return { error: `No location found for ZIP ${zip}.` }
    lat = Number(found.data.lat)
    lng = Number(found.data.lng)
    label = `${found.data.city}, ${found.data.state} ${zip}`
  } else {
    const [city, state] = raw.split(',').map((part) => part.trim())
    let q = admin.from('zip_codes').select('city, state, lat, lng').eq('country', 'US').ilike('city', city).limit(20)
    if (state) q = q.eq('state', state.toUpperCase())
    const found = await q
    const rows = found.data || []
    if (!rows.length) return { error: `No location found for ${raw}. Try a ZIP code or City, ST.` }
    lat = rows.reduce((sum: number, row: any) => sum + Number(row.lat), 0) / rows.length
    lng = rows.reduce((sum: number, row: any) => sum + Number(row.lng), 0) / rows.length
    label = `${rows[0].city}, ${rows[0].state}`
  }

  if (lat == null || lng == null || Number.isNaN(lat) || Number.isNaN(lng)) return { error: 'That place has no coordinates.' }
  const since90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
  const within15 = countNear(data.demandPoints, lat, lng, 15, since90)
  const within30 = countNear(data.demandPoints, lat, lng, 30, since90)
  const doctors = await fetchAllRows(admin, 'doctors', 'id, latitude, longitude, is_test, verification_status, user_id')
  const doctorsWithin30 = (doctors || []).filter((row: any) => {
    if (row.is_test || !row.user_id || row.verification_status === 'hidden') return false
    if (row.latitude == null || row.longitude == null) return false
    return haversineDistance(lat!, lng!, Number(row.latitude), Number(row.longitude)) <= 30
  }).length

  return {
    label,
    within15,
    within30,
    doctorsWithin30,
    recruitingLine: `${within30.total} people asked for a chiropractor within 30 miles of ${label} in the last 90 days.`,
  }
}
