import Link from 'next/link'
import { redirect } from 'next/navigation'
import { checkAdminAuth } from '@/lib/admin-auth'
import { listAgreements } from '@/lib/membership-agreement/store'
import { signedAtLabel } from '@/lib/membership-agreement/copy'

export const dynamic = 'force-dynamic'

export default async function AdminAgreementsPage() {
  try {
    await checkAdminAuth()
  } catch {
    redirect('/login?next=/admin/agreements')
  }
  const rows = await listAgreements()

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <header>
        <h1 className="font-heading text-2xl font-black text-white md:text-3xl">Signed agreements</h1>
        <p className="mt-1 text-sm text-gray-400">Every membership agreement signed on neurochiro.co, with the audit trail.</p>
      </header>
      <section className="overflow-hidden rounded-xl border border-white/5 bg-white/5">
        {rows.length === 0 ? (
          <div className="p-16 text-center text-sm text-gray-500">No signed agreements yet.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {rows.map((row) => (
              <Link
                key={row.id}
                href={`/admin/agreements/${row.id}`}
                className="flex flex-col justify-between gap-2 px-5 py-4 hover:bg-white/[0.03] sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{row.fullName}</p>
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    {row.practiceName} · {row.email} · {row.plan === 'monthly' ? 'Monthly' : 'Annual'}
                  </p>
                </div>
                <p className="shrink-0 text-xs text-gray-400">{signedAtLabel(row.signedAt)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
