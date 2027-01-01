import { adminLeadEmails, siteUrl } from './config'
import { classifyDigest, digestHasWork, type DigestRequest } from './digest-classify'
import { sendTracked } from './send'
import { isMissingColumn, isMissingTable } from './schema'
import { escapeHtml } from './validate'
import { getDoctorRecipients } from './recipients'

function hoursSince(value: string): number {
  return Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 3_600_000))
}

function cell(value: string): string {
  return `<td style="padding:8px;border-bottom:1px solid #e5e7eb;font-size:13px;">${escapeHtml(value)}</td>`
}

function table(headers: string[], rows: string[][]): string {
  if (rows.length === 0) return '<p>None.</p>'
  const head = headers.map((header) => `<th style="text-align:left;padding:8px;font-size:12px;">${escapeHtml(header)}</th>`).join('')
  const body = rows.map((row) => `<tr>${row.map(cell).join('')}</tr>`).join('')
  return `<table style="width:100%;border-collapse:collapse;margin:12px 0 24px;"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
}

function requestRows(rows: DigestRequest[]): string[][] {
  return rows.map((row) => [
    row.name || '',
    row.phone || '',
    row.doctorName || '',
    `${hoursSince(row.created_at)}h`,
    `${siteUrl()}/admin/contact-requests?focus=${row.id}`,
  ])
}

async function weeklyLeadsHtml(now: Date): Promise<string> {
  try {
    const { loadLeadTracker } = await import('@/lib/lead-tracker/load')
    const data = await loadLeadTracker(now)
    const top = [...data.doctors].sort((a, b) => b.last90 - a.last90 || b.allTime - a.allTime).slice(0, 8)
    return `
      <h2>Leads</h2>
      <p>Patient requests only. Instagram waitlist and demand mentions are listed under unmatched demand.</p>
      <h3>Top doctors by leads in the last 90 days</h3>
      ${table(['Doctor', 'Area', 'Last 90 days', 'All time'], top.map((row) => [row.name, [row.city, row.state].filter(Boolean).join(', '), String(row.last90), String(row.allTime)]))}
      <h3>Pro doctors with zero leads in 30 days</h3>
      ${table(['Doctor', 'Area', 'All time'], data.doctors.filter((row) => row.tier === 'pro' && (!row.lastLeadAt || new Date(row.lastLeadAt).getTime() < now.getTime() - 30 * 24 * 60 * 60 * 1000)).slice(0, 12).map((row) => [row.name, [row.city, row.state].filter(Boolean).join(', '), String(row.allTime)]))}
      <h3>Top unmatched demand areas</h3>
      ${table(['Area', 'Count'], data.topUnmatched.map((row) => [row.area, String(row.count)]))}
      <p>Doctor-reported patients: ${data.totals.doctorReported}. These found the office through NeuroChiro and contacted the doctor directly.</p>
    `
  } catch (err) {
    console.error('[LEADS] weekly leads section failed:', err instanceof Error ? err.message : err)
    return ''
  }
}

async function weeklyLeadsText(now: Date): Promise<string> {
  try {
    const { loadLeadTracker } = await import('@/lib/lead-tracker/load')
    const data = await loadLeadTracker(now)
    const top = [...data.doctors].sort((a, b) => b.last90 - a.last90).slice(0, 8)
    const zero = data.doctors.filter((row) => row.tier === 'pro' && (!row.lastLeadAt || new Date(row.lastLeadAt).getTime() < now.getTime() - 30 * 24 * 60 * 60 * 1000)).slice(0, 12)
    return [
      'Leads',
      ...top.map((row) => `${row.name}: ${row.last90} in 90 days`),
      `Zero leads in 30 days: ${zero.length}`,
      ...data.topUnmatched.slice(0, 5).map((row) => `${row.area}: ${row.count}`),
      `Doctor-reported patients: ${data.totals.doctorReported}`,
    ].join('\n')
  } catch {
    return ''
  }
}

async function logDigest(db: any, row: Record<string, unknown>): Promise<void> {
  const inserted = await db.from('lead_digest_log').insert(row)
  if (inserted.error && !isMissingTable(inserted.error)) {
    console.error('[LEADS] digest log failed:', inserted.error.message)
  }
}

async function loadDoctors(db: any, ids: string[]): Promise<Map<string, any>> {
  const map = new Map<string, any>()
  if (!ids.length) return map
  const full = await db.from('doctors').select('id, first_name, last_name, email, user_id, lead_notification_emails, lead_alert_phones').in('id', ids)
  const rows = full.error && isMissingColumn(full.error)
    ? (await db.from('doctors').select('id, first_name, last_name, email, user_id').in('id', ids)).data || []
    : full.data || []
  for (const doctor of rows) map.set(doctor.id, doctor)
  return map
}

export async function runLeadAdminDigest(db: any, now = new Date()): Promise<{
  sent: boolean
  open: number
  attention: number
  failed: number
  weekly: boolean
  error?: string
}> {
  const openRes = await db
    .from('contact_requests')
    .select('id, name, phone, status, created_at, doctor_id, acknowledged_at, contact_outcome, outcome_detail, patient_checkin_response')
    .in('status', ['new', 'doctor_unreachable', 'acknowledged'])
    .order('created_at', { ascending: true })
    .limit(400)
  if (openRes.error) console.error('[LEADS] digest open query failed:', openRes.error.message)

  const rawRows = openRes.data || []
  const doctorIds = [...new Set(rawRows.map((row: any) => row.doctor_id).filter(Boolean))] as string[]
  const doctors = await loadDoctors(db, doctorIds)
  const digestRows: DigestRequest[] = []
  for (const row of rawRows) {
    const doctor = row.doctor_id ? doctors.get(row.doctor_id) : null
    const recipients = doctor ? await getDoctorRecipients(doctor) : []
    const phones = Array.isArray(doctor?.lead_alert_phones) ? doctor.lead_alert_phones.filter((value: unknown) => typeof value === 'string' && value.trim()) : []
    digestRows.push({
      ...row,
      doctorName: doctor ? `Dr. ${doctor.first_name || ''} ${doctor.last_name || ''}`.trim() : '',
      doctorEmail: recipients[0] || null,
      doctorHasAlertPhone: phones.length > 0,
    })
  }
  const buckets = classifyDigest(digestRows, now)

  let failedRows: any[] = []
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
  const failed = await db
    .from('lead_notifications')
    .select('id, contact_request_id, kind, recipient, status, error, created_at')
    .in('status', ['failed', 'bounced'])
    .gte('created_at', dayAgo)
    .order('created_at', { ascending: false })
    .limit(200)
  if (failed.error && isMissingTable(failed.error)) {
    console.error('[LEADS] lead_notifications is missing. Digest will omit failed sends.', failed.error.message)
  } else if (failed.error) {
    console.error('[LEADS] digest failed-send query failed:', failed.error.message)
  } else {
    failedRows = failed.data || []
  }

  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/New_York' }).format(now)
  const weekly = weekday === 'Mon'
  const openCount = buckets.neverAcknowledged.length + buckets.voicemailStalls.length
  if (!digestHasWork(buckets) && failedRows.length === 0 && !weekly) {
    await logDigest(db, {
      kind: 'daily',
      sent: false,
      recipient: adminLeadEmails().join(', '),
      open_count: 0,
      attention_count: 0,
      failed_count: 0,
      error: null,
    })
    return { sent: false, open: 0, attention: 0, failed: 0, weekly: false }
  }

  const html = `
    <h1 style="font-size:22px;">${weekly ? 'Weekly lead summary' : 'Daily stalled requests'}</h1>
    <p>Never acknowledged, voicemail stalls, no answer, patients who said not yet, and doctors we cannot reach by email or text.</p>
    <h2>Never acknowledged (${buckets.neverAcknowledged.length})</h2>
    ${table(['Patient', 'Phone', 'Doctor', 'Age', 'Link'], requestRows(buckets.neverAcknowledged))}
    <h2>Voicemail or will call, still open (${buckets.voicemailStalls.length})</h2>
    ${table(['Patient', 'Phone', 'Doctor', 'Age', 'Link'], requestRows(buckets.voicemailStalls))}
    <h2>No answer (${buckets.noAnswer.length})</h2>
    ${table(['Patient', 'Phone', 'Doctor', 'Age', 'Link'], requestRows(buckets.noAnswer))}
    <h2>Patient said not yet (${buckets.patientNotYet.length})</h2>
    ${table(['Patient', 'Phone', 'Doctor', 'Age', 'Link'], requestRows(buckets.patientNotYet))}
    <h2>Doctors missing email or alert phone (${buckets.unreachableDoctors.length})</h2>
    ${table(['Patient', 'Phone', 'Doctor', 'Age', 'Link'], requestRows(buckets.unreachableDoctors))}
    <h2>Failed or bounced in the last 24 hours (${failedRows.length})</h2>
    ${table(['Kind', 'Status', 'Recipient', 'Error'], failedRows.map((row: any) => [row.kind || '', row.status || '', row.recipient || '', row.error || '']))}
    ${weekly ? await weeklyLeadsHtml(now) : ''}
  `
  const text = [
    weekly ? 'Weekly lead summary' : 'Daily stalled requests',
    `Never acknowledged: ${buckets.neverAcknowledged.length}`,
    `Voicemail stalls: ${buckets.voicemailStalls.length}`,
    `No answer: ${buckets.noAnswer.length}`,
    `Patient not yet: ${buckets.patientNotYet.length}`,
    `Doctors missing email or alert phone: ${buckets.unreachableDoctors.length}`,
    `Failed or bounced: ${failedRows.length}`,
    weekly ? await weeklyLeadsText(now) : '',
  ].filter(Boolean).join('\n')

  const sent = await sendTracked({
    requestId: null,
    kind: weekly ? 'admin_digest_weekly' : 'admin_digest',
    channel: 'email',
    to: adminLeadEmails(),
    subject: weekly
      ? `Weekly lead summary: ${openCount} still open`
      : `Stalled requests: ${buckets.neverAcknowledged.length} never acknowledged, ${buckets.voicemailStalls.length} voicemail`,
    html,
    text,
  })
  await logDigest(db, {
    kind: weekly ? 'weekly' : 'daily',
    sent: sent.ok,
    recipient: adminLeadEmails().join(', '),
    open_count: openCount,
    attention_count: buckets.patientNotYet.length + buckets.unreachableDoctors.length,
    failed_count: failedRows.length,
    error: sent.ok ? null : sent.error || 'send failed',
    provider_message_id: sent.id || null,
  })
  return {
    sent: sent.ok,
    open: openCount,
    attention: buckets.patientNotYet.length + buckets.unreachableDoctors.length,
    failed: failedRows.length,
    weekly,
    error: sent.ok ? undefined : sent.error,
  }
}
