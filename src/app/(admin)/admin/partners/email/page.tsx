import { listAdminPartners, listMonthlyEmailDrafts, listPartnerEvents } from '@/lib/partners/member-flow-data'
import { monthlyDoctorEmailHtml, MONTHLY_EMAIL_PLACEHOLDER } from '@/lib/partners/monthly-email'
import { partnerEventKindLabel, splitEvents } from '@/lib/partners/member-flow'
import EmailAdminClient from './email-admin-client'

export const dynamic = 'force-dynamic'

export default async function AdminMonthlyEmailPage() {
  const [partners, drafts, events] = await Promise.all([
    listAdminPartners(),
    listMonthlyEmailDrafts(),
    listPartnerEvents({ publishedOnly: true }),
  ])
  const split = splitEvents(events.events)
  const previewHtml = monthlyDoctorEmailHtml({
    ...MONTHLY_EMAIL_PLACEHOLDER,
    events: split.upcoming.map((event) => ({
      title: event.title,
      whenLabel: event.startsAt ? new Date(event.startsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date to be confirmed',
      kindLabel: partnerEventKindLabel(event.kind),
      href: 'https://www.neurochiro.co/doctor/events',
    })),
    replays: split.replays.map((event) => ({
      title: event.title,
      whenLabel: event.startsAt ? new Date(event.startsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date to be confirmed',
      kindLabel: partnerEventKindLabel(event.kind),
      href: 'https://www.neurochiro.co/doctor/events',
    })),
  })

  return (
    <div className="space-y-6 p-4 md:p-8">
      <header>
        <h1 className="font-heading text-2xl font-black text-[#1E2D3B]">Monthly doctor email</h1>
        <p className="mt-1 text-sm text-gray-600">Compose and preview the monthly note. Member sends stay locked. A test can go only to drray@neurochirodirectory.com.</p>
      </header>
      {!drafts.schemaReady ? <p className="text-sm text-red-700">The monthly email table is not in this database yet. Run the partner member flow migration.</p> : null}
      <EmailAdminClient
        partners={partners.filter((partner) => partner.is_active).map((partner) => ({ id: partner.id, name: partner.name }))}
        drafts={drafts.drafts.map((draft) => ({
          id: draft.id,
          subject: draft.subject,
          status: draft.status,
          scheduledFor: draft.scheduled_for,
        }))}
      />
      <section className="overflow-hidden rounded-2xl border bg-white">
        <p className="border-b px-4 py-3 text-sm font-bold">Preview with empty partner slot</p>
        <iframe title="Monthly email preview" className="h-[720px] w-full bg-[#FCF9F5]" srcDoc={previewHtml} />
      </section>
    </div>
  )
}
