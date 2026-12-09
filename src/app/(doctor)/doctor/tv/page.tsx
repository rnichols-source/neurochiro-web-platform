import { redirect } from 'next/navigation'
import { Tv } from 'lucide-react'
import EmptyState from '@/components/portal/EmptyState'
import PageHeader from '@/components/portal/PageHeader'
import ReceiptsView from '@/components/tv/ReceiptsView'
import { getPortalContext } from '@/lib/portal/context'
import { impactReportFor } from '@/lib/tv/impact-run'
import { monthLabel, monthRange, previousMonthOf } from '@/lib/tv/impact'
import { BILLING_LABEL, TIER_LABEL, TV_PRICES } from '@/lib/tv/plans'
import { currentFoundingState } from '@/lib/tv/founding-count'
import { isPrepayPeriod } from '@/lib/tv/prepay'
import { summarizeScans } from '@/lib/tv/qr'
import { scansForOffice } from '@/lib/tv/qr-store'
import { tvForDoctor } from '@/lib/tv/store'
import { ManageButtons } from '@/app/(public)/tv/manage/[token]/ManageButtons'

export const dynamic = 'force-dynamic'

function etMonthKey(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit' }).formatToParts(now)
  return `${parts.find((p) => p.type === 'year')?.value}-${parts.find((p) => p.type === 'month')?.value}`
}

export default async function DoctorTvPage() {
  const ctx = await getPortalContext()
  if (!ctx?.doctor) redirect('/login')
  const rows = (await tvForDoctor(ctx.doctor.id, ctx.email)).filter((r) => r.status !== 'incomplete')
  const row = rows.find((r) => r.status === 'active' || r.status === 'past_due') || rows[0]

  if (!row) {
    const founding = await currentFoundingState()
    return (
      <div className="max-w-3xl">
        <PageHeader title="NeuroChiro TV" description="A full loop on your waiting-room TV, with QR codes that count how many patients want to know more." />
        <EmptyState icon={Tv} title="No NeuroChiro TV on your account yet" sentence={`Members start at $${founding.open ? TV_PRICES.monthly.founding.branded : TV_PRICES.monthly.member.branded} a month${founding.open ? ' as one of the first 50 offices' : ''}. We ship the player, you plug it in.`} action={{ label: 'See plans', href: '/tv' }} />
      </div>
    )
  }

  const now = new Date()
  const month = etMonthKey(now)
  const [current, last, scans] = await Promise.all([
    impactReportFor(row, month),
    impactReportFor(row, previousMonthOf(month)),
    scansForOffice(row.id, monthRange(month).fromIso, monthRange(month).toIso),
  ])
  const days = summarizeScans(scans).byDay

  return (
    <div className="max-w-3xl">
      <PageHeader title="NeuroChiro TV" description="What patients did after they saw your screen." />
      <ReceiptsView
        practiceName={row.practiceName || ''}
        planLine={`${TIER_LABEL[row.tier]}, ${BILLING_LABEL[row.billing].toLowerCase()}, ${row.screens} TV${row.screens === 1 ? '' : 's'}`}
        current={current}
        last={last}
        currentLabel={monthLabel(month).split(' ')[0]}
        lastLabel={monthLabel(previousMonthOf(month)).split(' ')[0]}
        days={days}
        requestHref={`/tv/request/${row.intakeToken}`}
        billing={<ManageButtons token={row.intakeToken} canCancel={row.status !== 'canceled' && Boolean(row.subscriptionId)} prelaunch={isPrepayPeriod()} />}
      />
    </div>
  )
}
