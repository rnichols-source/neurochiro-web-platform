import Link from 'next/link'
import { notFound } from 'next/navigation'
import PageHeader from '@/components/portal/PageHeader'
import InterestForm from '@/components/partners/interest-form'
import { loadPartnerBySlug } from '@/lib/partners/member-flow-data'
import { trackingPath } from '@/lib/partners/member-flow'
import { getPortalContext } from '@/lib/portal/context'

export const dynamic = 'force-dynamic'

export default async function DoctorPartnerDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const loaded = await loadPartnerBySlug(slug)
  if (!loaded) notFound()
  const ctx = await getPortalContext()
  const partner = loaded.partner

  return (
    <div className="space-y-6">
      <PageHeader title={partner.name} description={partner.shortDescription || 'NeuroChiro Partner'} secondary={{ label: 'All partners', href: '/doctor/partners' }} />
      <section className="rounded-2xl border border-[#ECE8E1] bg-white p-5">
        <p className="text-xs font-bold text-[#D66829]">Member deal</p>
        <h2 className="mt-1 text-xl font-bold text-[#1E2D3B]">{partner.perkTitle || 'Member deal coming soon'}</h2>
        {partner.perkDescription && partner.perkDescription !== partner.perkTitle ? (
          <p className="mt-2 text-sm text-gray-600">{partner.perkDescription}</p>
        ) : null}
        {partner.perkCode ? (
          <p className="mt-3 text-sm text-gray-600">
            Reveal the member code in{' '}
            <Link href="/doctor/marketplace" className="font-bold text-[#D66829]">Member Discounts</Link>.
          </p>
        ) : null}
        {partner.websiteUrl ? (
          <a href={trackingPath(partner.slug)} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#D66829]">
            Visit {partner.name}
          </a>
        ) : null}
      </section>
      {partner.fullDescription ? (
        <section className="rounded-2xl border border-[#ECE8E1] bg-white p-5">
          <h2 className="text-lg font-bold text-[#1E2D3B]">About {partner.name}</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-gray-600">{partner.fullDescription}</p>
        </section>
      ) : null}
      <InterestForm
        vendorName={partner.name}
        vendorSlug={partner.slug}
        defaultName={ctx?.fullName || ''}
        defaultEmail={ctx?.email || ''}
        defaultClinic={ctx?.doctor?.clinic_name || ''}
      />
    </div>
  )
}
