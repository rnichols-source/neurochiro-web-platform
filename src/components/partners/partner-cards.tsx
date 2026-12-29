import Link from 'next/link'
import type { PartnerCard } from '@/lib/partners/member-flow'

export function PartnerCards({
  partners,
  hrefFor,
  emptyTitle,
  emptyBody,
}: {
  partners: PartnerCard[]
  hrefFor: (slug: string) => string
  emptyTitle: string
  emptyBody: string
}) {
  if (partners.length === 0) {
    return (
      <section className="rounded-2xl border border-[#ECE8E1] bg-white p-6">
        <h2 className="text-xl font-bold text-[#1E2D3B]">{emptyTitle}</h2>
        <p className="mt-2 text-sm text-gray-600">{emptyBody}</p>
      </section>
    )
  }

  return (
    <ul className="grid gap-4">
      {partners.map((partner) => (
        <li key={partner.id}>
          <Link href={hrefFor(partner.slug)} className="block rounded-2xl border border-[#ECE8E1] bg-white p-5">
            <p className="text-xs font-bold text-[#D66829]">{partner.category || 'NeuroChiro Partner'}</p>
            <h2 className="mt-1 text-xl font-bold text-[#1E2D3B]">{partner.name}</h2>
            {partner.shortDescription ? <p className="mt-2 text-sm text-gray-600">{partner.shortDescription}</p> : null}
            <p className="mt-3 text-sm font-bold text-[#1E2D3B]">
              {partner.perkTitle ? `Member deal: ${partner.perkTitle}` : 'Member deal coming soon'}
            </p>
            <p className="mt-3 text-sm font-bold text-[#D66829]">See the deal and get in touch</p>
          </Link>
        </li>
      ))}
    </ul>
  )
}
