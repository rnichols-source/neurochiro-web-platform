import { partnerDeliverableLabel, partnerPlanLabel, trackingUrl } from '@/lib/partners/member-flow'
import { PREVIEW_DELIVERABLES, PREVIEW_PARTNERS } from '@/lib/partners/preview-data'

export default function PreviewPartnerPortalPage() {
  const partner = PREVIEW_PARTNERS[0]
  return (
    <div className="space-y-6">
      <header>
        <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">Growth Partner · example</p>
        <h1 className="font-heading text-3xl font-black">Partner portal</h1>
        <p className="mt-2 text-sm text-gray-600">Example screen. Your page, member perk, schedule, doctor requests, and results. Summit Supplements is a made-up partner.</p>
      </header>
      <section className="grid gap-3 md:grid-cols-3">
        <Stat label="Page views" value="No live count on this example" />
        <Stat label="Tracking clicks" value="No live count on this example" />
        <Stat label="Doctor requests" value="No live count on this example" />
      </section>
      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Plan</h2>
        <p className="mt-2 text-sm">{partnerPlanLabel('monthly', 'trial')}</p>
        <p className="mt-1 text-sm text-gray-600">Tracking link: {trackingUrl(partner.slug)}</p>
      </section>
      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Member perk</h2>
        <p className="mt-2 text-sm">{partner.perkTitle}</p>
      </section>
      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Your schedule</h2>
        <ul className="mt-3 space-y-2">
          {PREVIEW_DELIVERABLES.map((item) => (
            <li key={item.id} className="rounded-xl bg-[#F5F3EF] p-3 text-sm">
              <p className="font-bold">{partnerDeliverableLabel(item.kind)}</p>
              <p>{item.periodLabel}{item.scheduledFor ? ` · ${item.scheduledFor}` : ''}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Doctor requests</h2>
        <p className="mt-2 text-sm text-gray-600">You see a doctor&apos;s name, practice, and email only when they choose to share them.</p>
        <p className="mt-2 text-sm text-gray-500">If a doctor keeps contact private, this list says a member doctor is interested and Dr. Ray will make the introduction.</p>
      </section>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-4">
      <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{label}</p>
      <p className="mt-1 text-sm font-bold">{value}</p>
    </div>
  )
}
