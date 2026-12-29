import Link from 'next/link'
import PageHeader from '@/components/portal/PageHeader'
import { PartnerCards } from '@/components/partners/partner-cards'
import { listActivePartners } from '@/lib/partners/member-flow-data'

export const dynamic = 'force-dynamic'

export default async function DoctorPartnersPage() {
  const { partners } = await listActivePartners()
  return (
    <div className="space-y-6">
      <PageHeader
        title="Partners"
        description="Brands that support NeuroChiro members. Each partner has a deal only members can use."
        secondary={{ label: 'Events and replays', href: '/doctor/events' }}
      />
      <PartnerCards
        partners={partners}
        hrefFor={(slug) => `/doctor/partners/${slug}`}
        emptyTitle="Partner deals are on the way"
        emptyBody="There are no live partners yet. When a partner is ready, you will see their member deal here, plus a simple way to say you are interested."
      />
      <p className="text-sm text-gray-600">
        Looking for a saved perk code?{' '}
        <Link href="/doctor/marketplace" className="font-bold text-[#D66829]">Open Member Discounts</Link>
      </p>
    </div>
  )
}
