import { redirect } from 'next/navigation'
import { checkAdminAuth } from '@/lib/admin-auth'
import { loadLeadTracker } from '@/lib/lead-tracker/load'
import { LeadTrackerClient } from './tracker-client'

export const dynamic = 'force-dynamic'

export default async function LeadTrackerPage() {
  try {
    await checkAdminAuth()
  } catch {
    redirect('/login?next=/admin/lead-tracker')
  }
  const data = await loadLeadTracker()
  const totals = data.totals
  return (
    <div className="space-y-6 px-4 py-6">
      <div>
        <h1 className="text-2xl font-black text-neuro-navy">Lead Tracker</h1>
        <p className="mt-1 max-w-3xl text-sm text-neuro-gray">Who is getting patient requests, whether those requests were delivered, and where unmatched demand is for recruiting. Patient requests are counted separately from Instagram waitlist and demand mentions.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Requests this month" value={totals.thisMonth} />
        <Stat label="Requests last 90 days" value={totals.last90} />
        <Stat label="Requests all time" value={totals.allTime} />
        <Stat label="Open or stalled" value={totals.openStalled} />
        <Stat label="Delivered" value={totals.delivered} />
        <Stat label="Contacted" value={totals.contacted} />
        <Stat label="Booked" value={totals.booked} />
        <Stat label="Started care" value={totals.startedCare} />
        <Stat label="Doctor-reported patients" value={totals.doctorReported} />
        <Stat label="Total patients from NeuroChiro" value={totals.totalFromNeuroChiro} />
      </div>
      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <h2 className="text-lg font-bold text-neuro-navy">Sources</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {data.sources.map((source) => (
            <li key={source.label}><strong>{source.label}:</strong> {source.count}. {source.note}</li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <h2 className="text-lg font-bold text-neuro-navy">Month by month</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase tracking-wide text-neuro-gray">
                <th className="py-2 pr-3">Month</th>
                <th className="py-2 pr-3">Requests</th>
                <th className="py-2 pr-3">Contacted</th>
                <th className="py-2 pr-3">Booked</th>
                <th className="py-2 pr-3">Started care</th>
              </tr>
            </thead>
            <tbody>
              {data.trend.map((row) => (
                <tr key={row.month} className="border-b border-black/5">
                  <td className="py-2 pr-3">{row.month}</td>
                  <td className="py-2 pr-3">{row.requests}</td>
                  <td className="py-2 pr-3">{row.contacted}</td>
                  <td className="py-2 pr-3">{row.booked}</td>
                  <td className="py-2 pr-3">{row.startedCare}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <h2 className="text-lg font-bold text-neuro-navy">Top unmatched demand, last 90 days</h2>
        <p className="mt-1 text-sm text-neuro-gray">Instagram waitlist and demand mentions with no member doctor within 30 miles.</p>
        <ul className="mt-2 space-y-1 text-sm">
          {data.topUnmatched.map((row) => <li key={row.area}>{row.area}: {row.count}</li>)}
        </ul>
      </section>
      <LeadTrackerClient rows={data.doctors} reported={data.reported} />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-4">
      <div className="text-2xl font-black text-neuro-navy">{value}</div>
      <div className="text-xs uppercase tracking-wide text-neuro-gray">{label}</div>
    </div>
  )
}
