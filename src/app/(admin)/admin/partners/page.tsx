import Link from 'next/link'
import { listAdminPartners, listAdminRequests, listPartnerEvents } from '@/lib/partners/member-flow-data'
import { partnerEventKindLabel, partnerPlanLabel } from '@/lib/partners/member-flow'
import { PARTNER_TIERS, partnerPlansSummary } from '@/lib/partners/offer'
import PartnersAdminClient from './partners-admin-client'

export const dynamic = 'force-dynamic'

export default async function AdminPartnersPage() {
  const [partners, requests, events] = await Promise.all([
    listAdminPartners(),
    listAdminRequests(),
    listPartnerEvents(),
  ])

  return (
    <div className="space-y-8 p-4 md:p-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-black text-[#1E2D3B]">Partners</h1>
          <p className="mt-1 text-sm text-gray-600">Add a partner, set the member deal, schedule events, and read doctor requests.</p>
          <p className="mt-2 text-sm text-gray-600">{partnerPlansSummary()}</p>
          <ul className="mt-2 space-y-1 text-sm text-gray-600">
            {PARTNER_TIERS.map((tier) => (
              <li key={tier.key}>{tier.name}: {tier.bestFor}</li>
            ))}
          </ul>
        </div>
        <Link href="/admin/partners/email" className="inline-flex min-h-11 items-center rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white">
          Monthly doctor email
        </Link>
      </header>

      <PartnersAdminClient
        partners={partners.map((partner) => ({
          id: partner.id,
          name: partner.name,
          slug: partner.slug,
          active: partner.is_active === true,
          planLabel: partnerPlanLabel(partner.partner_plan, partner.partner_plan_status),
        }))}
      />

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-black text-[#1E2D3B]">Scheduled events</h2>
        {events.events.length === 0 ? <p className="text-sm text-gray-500">No partner events yet.</p> : (
          <ul className="space-y-2">
            {events.events.map((event) => (
              <li key={event.id} className="rounded-2xl bg-white p-4 text-sm">
                <p className="font-bold">{event.title}</p>
                <p>{partnerEventKindLabel(event.kind)} · {event.vendorName || 'No partner'} · {event.published ? 'published' : 'draft'}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-black text-[#1E2D3B]">Doctor requests</h2>
        {requests.rows.length === 0 ? <p className="text-sm text-gray-500">No doctor requests yet.</p> : (
          <ul className="space-y-2">
            {requests.rows.map((row) => (
              <li key={String(row.id)} className="rounded-2xl bg-white p-4 text-sm">
                <p className="font-bold">{String(row.vendorName)} · {String(row.name)}</p>
                <p>{String(row.email)}{row.clinic ? ` · ${String(row.clinic)}` : ''}</p>
                <p className="mt-1 text-gray-600">{row.share_contact ? 'Doctor shared contact with the partner.' : 'Doctor kept contact private. Follow up yourself.'}</p>
                {row.message ? <p className="mt-1">{String(row.message)}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
