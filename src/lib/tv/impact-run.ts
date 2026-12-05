import 'server-only'

import { sendImpactReport, tvImpactReportsEnabled } from './emails'
import { buildImpactReport, monthRange, previousMonthOf, reportMonthFor, type ImpactReport, type MonthKey } from './impact.ts'
import { claimImpactReport, markImpactReportSent, releaseImpactReport, scansForOffice, tvLeadsForDoctor } from './qr-store'
import { listTvSubscriptions, type TvSubscription } from './store.ts'

/** Day of the month (New York) reports go out, for the month before. */
export const IMPACT_REPORT_DAY = 2

/** The numbers for one office and month. Read only. */
export async function impactReportFor(row: TvSubscription, month: MonthKey): Promise<ImpactReport> {
  const { fromIso, toIso } = monthRange(month)
  const prev = monthRange(previousMonthOf(month))
  const [scans, leads, previous] = await Promise.all([
    scansForOffice(row.id, fromIso, toIso),
    tvLeadsForDoctor(row.doctorId, fromIso, toIso),
    scansForOffice(row.id, prev.fromIso, prev.toIso),
  ])
  return buildImpactReport({
    month,
    practiceName: row.practiceName || '',
    contactName: row.contactName,
    scans,
    leadsBySlide: leads.bySlide,
    leadsTotal: leads.total,
    previousScans: previous.filter((s) => !s.isBot).length,
  })
}

/**
 * Sends last month's report to every live office that has not had one. Does nothing unless the flag is on.
 * Safe to run more than once: each office and month is claimed first.
 */
export async function sendMonthlyImpactReports(now: Date = new Date()): Promise<{ enabled: boolean; sent: number; skipped: number }> {
  if (!tvImpactReportsEnabled()) return { enabled: false, sent: 0, skipped: 0 }
  const month = reportMonthFor(now)
  const { rows } = await listTvSubscriptions()
  let sent = 0
  let skipped = 0
  for (const row of rows) {
    if (row.status !== 'active' && row.status !== 'past_due') continue
    if (row.createdAt >= monthRange(month).toIso) continue // signed up after that month ended
    const report = await impactReportFor(row, month)
    if (!(await claimImpactReport(row.id, month, { scans: report.scans, visitors: report.visitors, leads: report.leads }))) {
      skipped += 1
      continue
    }
    if (await sendImpactReport(row, report)) {
      await markImpactReportSent(row.id, month)
      sent += 1
    } else {
      await releaseImpactReport(row.id, month)
    }
  }
  return { enabled: true, sent, skipped }
}
