import { PartnerCards } from '@/components/partners/partner-cards'
import { PREVIEW_PARTNERS } from '@/lib/partners/preview-data'

export default function PreviewDoctorPartnersPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-black">Partners</h1>
        <p className="mt-1 text-sm text-gray-600">Brands that support NeuroChiro members. Each partner has a deal only members can use.</p>
      </header>
      <PartnerCards
        partners={PREVIEW_PARTNERS}
        hrefFor={(slug) => `/partners/preview/doctor/partners/${slug}`}
        emptyTitle="Partner pages are being set up"
        emptyBody="When a partner is live, you will see their member deal here."
      />
    </div>
  )
}
