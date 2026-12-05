/**
 * NeuroChiro TV monthly impact report: which month, what the numbers are, and the email that tells a doctor.
 * Pure: no database, no mail. The send logic lives in emails.ts behind a flag, and scripts/tv/impact-report.ts
 * renders reports to files without sending.
 */
import { slideFor, summarizeScans, type ScanRow, type SlideTotal } from './qr.ts'

export type MonthKey = string // 'YYYY-MM'

export function isMonthKey(value: unknown): value is MonthKey {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function monthLabel(month: MonthKey): string {
  const [year, m] = month.split('-').map(Number)
  return `${NAMES[m - 1]} ${year}`
}

export function monthName(month: MonthKey): string {
  return NAMES[Number(month.split('-')[1]) - 1]
}

function etOffsetHours(utcMs: number): number {
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', hourCycle: 'h23' }).format(new Date(utcMs)))
  const utcHour = new Date(utcMs).getUTCHours()
  let diff = utcHour - hour
  if (diff < 0) diff += 24
  return diff // 5 in winter, 4 in summer
}

/** The instant the month starts in New York, as an ISO string. */
export function monthStartEt(month: MonthKey): string {
  const [year, m] = month.split('-').map(Number)
  const guess = Date.UTC(year, m - 1, 1, 12)
  const offset = etOffsetHours(guess)
  return new Date(Date.UTC(year, m - 1, 1, offset)).toISOString()
}

export function nextMonth(month: MonthKey): MonthKey {
  const [year, m] = month.split('-').map(Number)
  return m === 12 ? `${year + 1}-01` : `${year}-${String(m + 1).padStart(2, '0')}`
}

export function previousMonthOf(month: MonthKey): MonthKey {
  const [year, m] = month.split('-').map(Number)
  return m === 1 ? `${year - 1}-12` : `${year}-${String(m - 1).padStart(2, '0')}`
}

export function monthRange(month: MonthKey): { fromIso: string; toIso: string } {
  return { fromIso: monthStartEt(month), toIso: monthStartEt(nextMonth(month)) }
}

/** The month before the one that contains `now`, in New York. This is the month a report covers. */
export function reportMonthFor(now: Date): MonthKey {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit' }).formatToParts(now)
  const year = parts.find((p) => p.type === 'year')?.value
  const month = parts.find((p) => p.type === 'month')?.value
  return previousMonthOf(`${year}-${month}`)
}

export type ImpactReport = {
  month: MonthKey
  practiceName: string
  firstName: string
  scans: number
  visitors: number
  leads: number
  bySlide: (SlideTotal & { leads: number })[]
  previousScans: number | null
}

/** "Dr. Jane Doe" becomes "Dr. Doe". Anyone else gets a first name. Falls back to "Doctor". */
export function greetingName(contactName: string | null): string {
  const parts = (contactName || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'Doctor'
  if (/^dr\.?$/i.test(parts[0])) return parts.length > 1 ? `Dr. ${parts[parts.length - 1]}` : 'Doctor'
  return parts[0]
}

export function buildImpactReport(input: {
  month: MonthKey
  practiceName: string
  contactName: string | null
  scans: ScanRow[]
  leadsBySlide: Record<string, number>
  leadsTotal: number
  previousScans: number | null
}): ImpactReport {
  const summary = summarizeScans(input.scans)
  const keys = new Set([...summary.bySlide.map((s) => s.slideKey), ...Object.keys(input.leadsBySlide)])
  const bySlide = [...keys]
    .map((slideKey) => {
      const found = summary.bySlide.find((s) => s.slideKey === slideKey)
      return { slideKey, label: slideFor(slideKey).label, scans: found?.scans || 0, visitors: found?.visitors || 0, leads: input.leadsBySlide[slideKey] || 0 }
    })
    .sort((a, b) => b.scans - a.scans || b.leads - a.leads || a.slideKey.localeCompare(b.slideKey))
  return {
    month: input.month,
    practiceName: input.practiceName || 'your practice',
    firstName: greetingName(input.contactName),
    scans: summary.scans,
    visitors: summary.visitors,
    leads: input.leadsTotal,
    bySlide,
    previousScans: input.previousScans,
  }
}

function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function changeLine(report: ImpactReport): string | null {
  if (report.previousScans == null || report.previousScans <= 0) return null
  const diff = report.scans - report.previousScans
  if (diff === 0) return `Same as ${monthName(previousMonthOf(report.month))}.`
  return `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} from ${monthName(previousMonthOf(report.month))}.`
}

export function reportSubject(report: ImpactReport): string {
  return `Your NeuroChiro TV report for ${monthName(report.month)}`
}

export type ImpactLinks = { dashboardUrl: string; requestUrl: string | null }

/** The email body (inside the standard NeuroChiro wrapper). No sign-off. */
export function renderImpactBody(report: ImpactReport, links: ImpactLinks): string {
  const stat = (value: number, caption: string) =>
    `<td style="text-align:center;padding:16px 8px;"><div style="font-size:34px;font-weight:900;color:#1E2D3B;line-height:1;">${value.toLocaleString('en-US')}</div><div style="font-size:12px;color:#6B7280;margin-top:6px;">${esc(caption)}</div></td>`
  const rows = report.bySlide
    .slice(0, 6)
    .map(
      (s) =>
        `<tr><td style="padding:8px 0;border-top:1px solid #F3F4F6;">${esc(s.label)}</td><td style="padding:8px 0;border-top:1px solid #F3F4F6;text-align:right;">${s.scans}</td><td style="padding:8px 0;border-top:1px solid #F3F4F6;text-align:right;">${s.leads}</td></tr>`,
    )
    .join('')
  const change = changeLine(report)
  const quiet = report.scans === 0 && report.leads === 0
  const top = report.bySlide[0]
  return `
    <h1>${esc(monthName(report.month))} on your screen</h1>
    <p>Hi ${esc(report.firstName)}, here is what the QR codes on ${esc(report.practiceName)}'s NeuroChiro TV did in ${esc(monthLabel(report.month))}.</p>
    <table role="presentation" width="100%" style="border-collapse:collapse;background:#FCF9F5;border-radius:16px;margin:8px 0 20px;"><tr>
      ${stat(report.scans, 'QR scans')}${stat(report.visitors, 'different phones')}${stat(report.leads, 'notes sent to your office')}
    </tr></table>
    ${change ? `<p>${esc(change)}</p>` : ''}
    ${
      quiet
        ? `<p>No scans were recorded this month. Patients scan when someone points them to the screen, so a quick line from your front desk ("scan the code on the TV if you want to know more") is the easiest way to start.</p>`
        : `<p>${top && top.scans > 0 ? `Your most scanned slide was <strong>${esc(top.label)}</strong>.` : ''} A scan means a patient pointed a phone at your screen. It is not a visit, and we never see who scanned unless they send your office a note.</p>`
    }
    ${
      rows
        ? `<table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px;margin-bottom:20px;"><tr style="color:#6B7280;font-size:12px;"><td>Slide</td><td style="text-align:right;">Scans</td><td style="text-align:right;">Notes</td></tr>${rows}</table>`
        : ''
    }
    <p style="text-align:center;margin:24px 0;"><a href="${links.dashboardUrl}" style="display:inline-block;background:#D66829;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;">See your numbers</a></p>
    ${links.requestUrl ? `<p>Want a promo or event on the screen next month? <a href="${links.requestUrl}">Send a request</a>.</p>` : ''}
    <p>Questions about your screen? Just reply to this email.</p>`
}

/** Plain text twin of the report, for logs and the generator script. */
export function renderImpactText(report: ImpactReport): string {
  const lines = [
    `${report.practiceName}: ${monthLabel(report.month)}`,
    `QR scans: ${report.scans}`,
    `Different phones: ${report.visitors}`,
    `Notes sent to the office: ${report.leads}`,
  ]
  for (const s of report.bySlide.slice(0, 6)) lines.push(`  ${s.label}: ${s.scans} scan${s.scans === 1 ? '' : 's'}, ${s.leads} note${s.leads === 1 ? '' : 's'}`)
  return lines.join('\n')
}
