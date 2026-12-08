import Link from 'next/link'
import { redirect } from 'next/navigation'
import { checkAdminAuth } from '@/lib/admin-auth'
import { monthLabel, monthRange, previousMonthOf } from '@/lib/tv/impact'
import { QR_SLIDES, qrUrl } from '@/lib/tv/qr'
import { codesForOffice, scanTotalsByOffice } from '@/lib/tv/qr-store'
import { listTvSubscriptions } from '@/lib/tv/store'
import { MintButton } from './MintButton'

export const dynamic = 'force-dynamic'

function etMonthKey(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit' }).formatToParts(now)
  return `${parts.find((p) => p.type === 'year')?.value}-${parts.find((p) => p.type === 'month')?.value}`
}

export default async function AdminTvReceiptsPage() {
  try {
    await checkAdminAuth()
  } catch {
    redirect('/login?next=/admin/tv/receipts')
  }
  const month = etMonthKey(new Date())
  const prev = previousMonthOf(month)
  const [{ rows }, now, before] = await Promise.all([
    listTvSubscriptions(),
    scanTotalsByOffice(monthRange(month).fromIso, monthRange(month).toIso),
    scanTotalsByOffice(monthRange(prev).fromIso, monthRange(prev).toIso),
  ])
  const live = rows.filter((r) => r.status === 'active' || r.status === 'past_due')
  const codes = await Promise.all(live.map((r) => codesForOffice(r.id)))
  const total = [...now.perOffice.values()].reduce((sum, v) => sum + v.scans, 0)

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <h1 className="font-heading text-2xl font-black text-white md:text-3xl">NeuroChiro TV receipts</h1>
          <p className="mt-1 text-sm text-gray-400">QR scans per office. Counts only, no patient detail. Bots are left out.</p>
          <p className="mt-2 text-sm text-gray-300">{monthLabel(month)}: {total} scan{total === 1 ? '' : 's'} across {now.perOffice.size} source{now.perOffice.size === 1 ? '' : 's'} · {QR_SLIDES.length} slide{QR_SLIDES.length === 1 ? '' : 's'} in the registry</p>
        </div>
        <Link href="/admin/tv" className="min-h-9 self-start rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/10">Back to NeuroChiro TV</Link>
      </header>

      {now.tablesMissing ? (
        <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
          The QR tables are not set up yet. Apply the tv_qr_receipts migration first.
        </p>
      ) : null}

      <section className="overflow-x-auto rounded-xl border border-white/5 bg-white/5">
        {live.length === 0 ? (
          <div className="p-16 text-center text-sm text-gray-500">No live NeuroChiro TV offices yet.</div>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-gray-400">
              <tr>
                <th className="px-4 py-3 font-bold">Practice</th>
                <th className="px-4 py-3 text-right font-bold">{monthLabel(month).split(' ')[0]} scans</th>
                <th className="px-4 py-3 text-right font-bold">Different phones</th>
                <th className="px-4 py-3 text-right font-bold">{monthLabel(prev).split(' ')[0]} scans</th>
                <th className="px-4 py-3 font-bold">Codes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {live.map((row, i) => {
                const a = now.perOffice.get(row.id)
                const b = before.perOffice.get(row.id)
                const officeCodes = codes[i]
                return (
                  <tr key={row.id} className="align-top">
                    <td className="px-4 py-3 text-white">{row.practiceName || row.email}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-white">{a?.scans ?? 0}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-300">{a?.visitors ?? 0}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-300">{b?.scans ?? 0}</td>
                    <td className="px-4 py-3">
                      <details>
                        <summary className="cursor-pointer text-xs text-gray-300">{officeCodes.length} of {QR_SLIDES.length}</summary>
                        <ul className="mt-2 space-y-1 text-xs text-gray-300">
                          {officeCodes.map((c) => (
                            <li key={c.id}>{c.slideKey}: <span className="font-mono text-white">{qrUrl(c.code)}</span></li>
                          ))}
                        </ul>
                      </details>
                      <div className="mt-2"><MintButton id={row.id} has={officeCodes.length > 0} /></div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
