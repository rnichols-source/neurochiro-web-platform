/**
 * Renders NeuroChiro TV monthly impact reports to files. It never sends anything and never touches the database.
 *
 *   node --experimental-strip-types scripts/tv/impact-report.ts --sample
 *   node --experimental-strip-types scripts/tv/impact-report.ts --input offices.json --month 2027-01 --out tmp/reports
 *
 * offices.json: [{ "practiceName": "...", "contactName": "...", "leadsBySlide": {"closing": 2}, "previousScans": 12,
 *                  "scans": [{ "slideKey": "welcome", "visitorHash": "a1", "scannedAt": "2027-01-04T15:00:00Z", "isBot": false }] }]
 *
 * Live reports are sent by the daily cron on the 2nd, and only when NEUROCHIRO_TV_IMPACT_REPORTS=true.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildImpactReport, isMonthKey, renderImpactBody, renderImpactText, reportSubject } from '../../src/lib/tv/impact.ts'
import type { ScanRow } from '../../src/lib/tv/qr.ts'

type OfficeInput = {
  practiceName: string
  contactName?: string | null
  leadsBySlide?: Record<string, number>
  previousScans?: number | null
  scans: ScanRow[]
}

function arg(name: string): string | null {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] ?? '' : null
}

function sampleOffices(month: string): OfficeInput[] {
  const scan = (slideKey: string, who: string, day: number, bot = false): ScanRow => ({
    slideKey,
    visitorHash: who,
    scannedAt: `${month}-${String(day).padStart(2, '0')}T15:00:00Z`,
    isBot: bot,
  })
  return [
    {
      practiceName: 'Sample Family Chiropractic',
      contactName: 'Dr. Sample Doctor',
      leadsBySlide: { closing: 2 },
      previousScans: 9,
      scans: [
        scan('welcome', 'a', 4), scan('welcome', 'b', 4), scan('welcome', 'a', 5), scan('closing', 'c', 6), scan('closing', 'd', 9),
        scan('closing', 'e', 12), scan('review', 'f', 13), scan('welcome', 'g', 14), scan('welcome', 'bot', 15, true),
      ],
    },
    { practiceName: 'Quiet Month Chiropractic', contactName: 'Dr. Quiet', previousScans: 0, scans: [] },
  ]
}

const month = arg('--month') || '2027-01'
if (!isMonthKey(month)) {
  console.error('--month must look like 2027-01')
  process.exit(1)
}
const inputPath = arg('--input')
if (!inputPath && !process.argv.includes('--sample')) {
  console.error('Pass --sample or --input offices.json. This script only writes files, it never sends.')
  process.exit(1)
}
const offices: OfficeInput[] = inputPath ? JSON.parse(readFileSync(inputPath, 'utf8')) : sampleOffices(month)
const out = arg('--out') || 'tmp/tv-impact-reports'
mkdirSync(out, { recursive: true })

const index: string[] = []
offices.forEach((office, i) => {
  const report = buildImpactReport({
    month,
    practiceName: office.practiceName,
    contactName: office.contactName ?? null,
    scans: office.scans,
    leadsBySlide: office.leadsBySlide || {},
    leadsTotal: Object.values(office.leadsBySlide || {}).reduce((a, b) => a + b, 0),
    previousScans: office.previousScans ?? null,
  })
  const body = renderImpactBody(report, { dashboardUrl: 'https://neurochiro.co/doctor/tv', requestUrl: 'https://neurochiro.co/tv' })
  const name = `${String(i + 1).padStart(2, '0')}-${office.practiceName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
  writeFileSync(join(out, `${name}.html`), `<!doctype html><meta charset="utf-8"><title>${reportSubject(report)}</title><body style="font-family:Arial,sans-serif;max-width:560px;margin:24px auto;color:#1f2937">${body}</body>`)
  writeFileSync(join(out, `${name}.txt`), `${reportSubject(report)}\n\n${renderImpactText(report)}\n`)
  index.push(`${office.practiceName}: ${report.scans} scans, ${report.visitors} phones, ${report.leads} notes`)
})
console.log(index.join('\n'))
console.log(`Wrote ${offices.length} report${offices.length === 1 ? '' : 's'} to ${out}. Nothing was sent.`)
