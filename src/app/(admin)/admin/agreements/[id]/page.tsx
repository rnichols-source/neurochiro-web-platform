import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { checkAdminAuth } from '@/lib/admin-auth'
import { loadAgreement } from '@/lib/membership-agreement/store'
import { addressLine, certificateRows, signedAtLabel } from '@/lib/membership-agreement/copy'
import { planSummary } from '@/lib/membership-agreement/text'

export const dynamic = 'force-dynamic'

export default async function AdminAgreementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  try {
    await checkAdminAuth()
  } catch {
    redirect('/login?next=/admin/agreements')
  }
  const { id } = await params
  const row = await loadAgreement(id)
  if (!row) notFound()

  const facts: Array<[string, string]> = [
    ['Member', `${row.fullName}${row.credentials ? `, ${row.credentials}` : ''}`],
    ['Practice', row.practiceName],
    ['Address', addressLine(row)],
    ['Email', row.email],
    ['Phone', row.phone],
    ['Plan', planSummary(row.plan, row.priceLabel)],
    ['Signed on', signedAtLabel(row.signedAt)],
    ...certificateRows(row),
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <p>
        <Link href="/admin/agreements" className="text-sm font-bold text-neuro-orange">Back to membership agreements</Link>
      </p>
      <header>
        <h1 className="font-heading text-2xl font-black text-white">{row.fullName}</h1>
        <p className="mt-1 text-sm text-gray-400">{row.practiceName} · signed {signedAtLabel(row.signedAt)}</p>
      </header>
      <section className="overflow-hidden rounded-xl border border-white/5 bg-white/5 p-5">
        <h2 className="mb-3 text-base font-bold text-white">Certificate of completion</h2>
        <dl className="space-y-2 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="grid gap-1 sm:grid-cols-[160px_1fr]">
              <dt className="font-bold text-gray-400">{label}</dt>
              <dd className="break-all text-white">{value || '—'}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6">
          <a
            href={`/admin/agreements/${row.id}/pdf`}
            className="inline-flex min-h-11 items-center rounded-lg bg-neuro-orange px-4 text-sm font-bold text-white"
          >
            Download signed PDF
          </a>
        </p>
      </section>
    </div>
  )
}
