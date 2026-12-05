import Link from 'next/link'
import type { ReactNode } from 'react'
import type { ImpactReport } from '@/lib/tv/impact'

export type ReceiptsViewProps = {
  practiceName: string
  planLine: string
  current: ImpactReport
  last: ImpactReport
  currentLabel: string
  lastLabel: string
  /** Scans per day for the current month, oldest first. */
  days: { day: string; scans: number }[]
  requestHref: string | null
  /** The billing buttons, passed in so this view stays free of client code. */
  billing: ReactNode
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="bg-white border border-portal-border rounded-xl px-4 py-4">
      <p className="text-[15px] text-portal-ink-2">{label}</p>
      <p className="mt-1 text-3xl font-bold text-portal-ink tabular-nums">{value.toLocaleString('en-US')}</p>
      <p className="mt-1 text-sm text-portal-muted">{hint}</p>
    </div>
  )
}

function DayBars({ days }: { days: { day: string; scans: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.scans))
  return (
    <div className="flex h-28 items-end gap-1" role="img" aria-label={`Scans per day this month, highest ${max}`}>
      {days.map((d) => (
        <div key={d.day} className="flex-1 min-w-[3px] rounded-t bg-portal-accent/80" style={{ height: `${Math.max(4, (d.scans / max) * 100)}%` }} title={`${d.day}: ${d.scans}`} />
      ))}
    </div>
  )
}

export default function ReceiptsView(props: ReceiptsViewProps) {
  const { current, last } = props
  const quiet = current.scans === 0 && last.scans === 0
  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="QR scans" value={current.scans} hint={`${props.currentLabel} so far. ${props.lastLabel}: ${last.scans}`} />
        <Stat label="Different phones" value={current.visitors} hint="One phone counts once a day for each slide" />
        <Stat label="Notes to your office" value={current.leads} hint={`Patients who wrote to you after a scan. ${props.lastLabel}: ${last.leads}`} />
      </section>

      {quiet ? (
        <section className="bg-white border border-portal-border rounded-xl px-4 py-5">
          <h2 className="text-lg font-bold text-portal-ink">No scans yet</h2>
          <p className="mt-1 text-[15px] leading-6 text-portal-ink-2">
            Patients scan when someone points them to the screen. A quick line from your front desk, such as &quot;scan the code on the TV if you want to know more&quot;, is the easiest way to start.
          </p>
        </section>
      ) : (
        <>
          {props.days.length > 0 ? (
            <section className="bg-white border border-portal-border rounded-xl px-4 py-4">
              <h2 className="text-lg font-bold text-portal-ink">Scans each day in {props.currentLabel}</h2>
              <div className="mt-4">
                <DayBars days={props.days} />
              </div>
            </section>
          ) : null}
          {current.bySlide.length > 0 ? (
            <section className="bg-white border border-portal-border rounded-xl">
              <h2 className="px-4 pt-4 text-lg font-bold text-portal-ink">What patients scanned</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[15px]">
                  <thead>
                    <tr className="text-sm text-portal-muted">
                      <th className="px-4 py-2 font-bold">Slide</th>
                      <th className="px-4 py-2 text-right font-bold">Scans</th>
                      <th className="px-4 py-2 text-right font-bold">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {current.bySlide.map((s) => (
                      <tr key={s.slideKey} className="border-t border-portal-border">
                        <td className="px-4 py-3 text-portal-ink">{s.label}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-portal-ink">{s.scans}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-portal-ink">{s.leads}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </>
      )}

      <p className="text-sm leading-6 text-portal-ink-2">
        A scan means a patient pointed a phone at your screen. It is not a visit, and we never see who scanned unless they send your office a note. A report with these numbers arrives by email in the first days of each month.
      </p>

      <section className="bg-white border border-portal-border rounded-xl px-4 py-4">
        <h2 className="text-lg font-bold text-portal-ink">Your plan</h2>
        <p className="mt-1 text-[15px] text-portal-ink-2">{props.practiceName ? `${props.practiceName}: ` : ''}{props.planLine}</p>
        <div className="mt-4">{props.billing}</div>
        {props.requestHref ? (
          <p className="mt-4 text-[15px]">
            <Link href={props.requestHref} className="font-bold text-portal-accent underline">Send a promo or spotlight request</Link>
          </p>
        ) : null}
      </section>
    </div>
  )
}
