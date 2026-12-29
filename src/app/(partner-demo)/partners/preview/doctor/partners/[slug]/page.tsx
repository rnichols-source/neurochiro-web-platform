import { notFound } from 'next/navigation'
import InterestForm from '@/components/partners/interest-form'
import { PREVIEW_PARTNERS } from '@/lib/partners/preview-data'

export default async function PreviewDoctorPartnerDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const partner = PREVIEW_PARTNERS.find((item) => item.slug === slug)
  if (!partner) notFound()
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-black">{partner.name}</h1>
        <p className="mt-1 text-sm text-gray-600">{partner.shortDescription}</p>
      </header>
      <section className="rounded-2xl border border-[#ECE8E1] bg-white p-5">
        <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">Member deal</p>
        <h2 className="mt-1 font-heading text-xl font-black">{partner.perkTitle}</h2>
        <p className="mt-2 text-sm text-gray-600">This deal is for member doctors. The code stays in the portal.</p>
      </section>
      <InterestForm
        vendorName={partner.name}
        vendorSlug={partner.slug}
        defaultName="Dr. Example"
        defaultEmail="doctor@example.com"
        defaultClinic="Example Family Chiropractic"
        preview
      />
    </div>
  )
}
