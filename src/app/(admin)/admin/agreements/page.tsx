import Link from 'next/link'
import { redirect } from 'next/navigation'
import { checkAdminAuth } from '@/lib/admin-auth'
import { loadRoster } from '@/lib/membership-agreement/roster'
import { signedAtLabel } from '@/lib/membership-agreement/copy'
import { matchesFilter, parseFilter, REMINDER_DAYS, type AgreementFilter } from '@/lib/membership-agreement/status'
import { RowActions } from './RowActions'

export const dynamic = 'force-dynamic'

const FILTERS: Array<{ key: AgreementFilter; label: string }> = [
  { key: 'all', label: 'All paid members' },
  { key: 'unsigned', label: 'Not signed' },
  { key: 'overdue', label: `Overdue (${REMINDER_DAYS[0]}+ days)` },
  { key: 'signed', label: 'Signed' },
]

function day(value: string | null | undefined): string {
  if (!value) return 'n/a'
  return new Date(value).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' })
}

export default async function AdminAgreementsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  try {
    await checkAdminAuth()
  } catch {
    redirect('/login?next=/admin/agreements')
  }
  const filter = parseFilter((await searchParams).filter)
  const roster = await loadRoster()
  const rows = roster.rows.filter((row) => matchesFilter(row.status, filter))
  const signedCount = roster.rows.filter((row) => row.status.signed).length
  const unsignedRequired = roster.rows.filter((row) => !row.status.signed && row.status.required).length
  const overdue = roster.rows.filter((row) => row.status.reminder !== null).length

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <header>
        <h1 className="font-heading text-2xl font-black text-white md:text-3xl">Membership agreements</h1>
        <p className="mt-1 text-sm text-gray-400">
          Every paid member and whether they have signed. Members sign from a personal link in their welcome email. Use Copy link to paste it into that email.
        </p>
        <p className="mt-2 text-sm text-gray-300">
          {signedCount} signed · {unsignedRequired} waiting · {overdue} overdue ({REMINDER_DAYS.join(' and ')} day flags). Nothing is emailed automatically.
        </p>
      </header>

      {roster.tablesMissing ? (
        <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
          The agreement tables are not set up yet, so links cannot be created. Apply the membership agreements migration first.
        </p>
      ) : null}

      <nav aria-label="Filter" className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <Link
            key={item.key}
            href={item.key === 'all' ? '/admin/agreements' : `/admin/agreements?filter=${item.key}`}
            className={`min-h-9 rounded-lg px-3 py-2 text-xs font-bold ${filter === item.key ? 'bg-neuro-orange text-white' : 'border border-white/10 text-gray-300 hover:bg-white/10'}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <section className="overflow-hidden rounded-xl border border-white/5 bg-white/5">
        {rows.length === 0 ? (
          <div className="p-16 text-center text-sm text-gray-500">No members match this filter.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {rows.map((row) => {
              const { status, request } = row
              return (
                <div key={row.doctorId} className="flex flex-col justify-between gap-3 px-5 py-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium text-white">
                      {row.name}
                      {row.isFounding ? <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gray-300">Founding</span> : null}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {row.practiceName || 'No practice name'} · {row.email} · {request?.plan ? (request.plan === 'monthly' ? 'Monthly' : 'Annual') : 'Plan not recorded'}
                    </p>
                    <p className="text-xs text-gray-400">
                      Paid {day(row.paidAt)}
                      {request?.sentAt ? ` · Link sent ${day(request.sentAt)}${request.sendCount > 0 ? ` (${request.sendCount} email${request.sendCount === 1 ? '' : 's'})` : ''}` : ' · Link not sent yet'}
                      {request?.viewedAt && !status.signed ? ` · Opened ${day(request.viewedAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 lg:items-end">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${status.signed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/10 text-gray-200'}`}>
                        {status.label}
                      </span>
                      {status.signed ? (
                        <span className="text-xs text-gray-400">{signedAtLabel(request?.signedAt || '')}</span>
                      ) : null}
                      {status.reminder ? (
                        <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-bold text-amber-200">
                          {status.reminder} day flag{status.neverSent ? ', link never sent' : ''}
                        </span>
                      ) : null}
                      {!status.signed && !status.required ? (
                        <span className="text-xs text-gray-500">Joined before the agreement</span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {request?.agreementId ? (
                        <>
                          <Link href={`/admin/agreements/${request.agreementId}`} className="min-h-9 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/10">
                            View signed copy
                          </Link>
                          <a href={`/admin/agreements/${request.agreementId}/pdf`} className="min-h-9 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/10">
                            Download PDF
                          </a>
                        </>
                      ) : null}
                      <RowActions doctorId={row.doctorId} email={row.email} signed={status.signed} hasLink={Boolean(request)} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
      {roster.truncated ? <p className="text-xs text-gray-500">Showing the first 1,000 paid members.</p> : null}
    </div>
  )
}
