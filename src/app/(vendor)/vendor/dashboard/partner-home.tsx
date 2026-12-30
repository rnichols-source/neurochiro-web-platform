"use client"

import { useState } from 'react'
import Link from 'next/link'
import { saveVendorPerk } from './synapse-actions'
import { savePartnerAsset, savePartnerPage } from './partner-actions'
import { partnerDeliverableLabel, partnerEventKindLabel, partnerPlanLabel, trackingUrl } from '@/lib/partners/member-flow'
import { partnerPlansSummary } from '@/lib/partners/offer'
import type { PartnerDeliverableView, PartnerEventView } from '@/lib/partners/member-flow'

type Home = {
  name: string
  slug: string | null
  website: string
  shortDescription: string
  fullDescription: string
  plan: string | null
  planStatus: string | null
  views: number
  clicks: number
  requests: number
  perkTitle: string
  perkDescription: string
  perkCode: string
  perkId: string | null
  events: PartnerEventView[]
  deliverables: PartnerDeliverableView[]
}

export default function PartnerHome({ data, infoRequests }: { data: Home; infoRequests: React.ReactNode }) {
  const [note, setNote] = useState<string | null>(null)
  const [page, setPage] = useState({
    name: data.name,
    website: data.website,
    shortDescription: data.shortDescription,
    fullDescription: data.fullDescription,
  })
  const [perk, setPerk] = useState({
    title: data.perkTitle,
    description: data.perkDescription,
    code: data.perkCode,
  })

  return (
    <div className="min-h-dvh space-y-6 bg-[#F5F3EF] p-4 text-[#1E2D3B] md:p-10">
      <header>
        <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">NeuroChiro Partner</p>
        <h1 className="font-heading text-3xl font-black">Partner portal</h1>
        <p className="mt-2 text-sm text-gray-600">Your page, member perk, schedule, doctor requests, and results.</p>
      </header>

      {note ? <p className="text-sm">{note}</p> : null}

      <section className="grid gap-3 md:grid-cols-3">
        <Stat label="Page views" value={data.views} />
        <Stat label="Tracking clicks" value={data.clicks} />
        <Stat label="Doctor requests" value={data.requests} />
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Plan</h2>
        <p className="mt-2 text-sm">{partnerPlanLabel(data.plan, data.planStatus)}</p>
        <p className="mt-1 text-sm text-gray-600">{partnerPlansSummary()} Billing questions go to Dr. Ray.</p>
        {data.slug ? (
          <p className="mt-3 text-sm">
            Tracking link:{' '}
            <span className="font-bold">{trackingUrl(data.slug)}</span>
          </p>
        ) : null}
        {data.slug ? (
          <Link href={`/marketplace/${data.slug}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#D66829]">
            View public page
          </Link>
        ) : null}
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Your page</h2>
        <form className="mt-3 space-y-3" onSubmit={async (event) => {
          event.preventDefault()
          const result = await savePartnerPage(page)
          setNote('error' in result ? result.error : 'Page saved.')
        }}>
          <input value={page.name} onChange={(event) => setPage({ ...page, name: event.target.value })} className="min-h-11 w-full rounded-xl border bg-gray-50 px-3 text-sm" />
          <input value={page.website} onChange={(event) => setPage({ ...page, website: event.target.value })} placeholder="https://" className="min-h-11 w-full rounded-xl border bg-gray-50 px-3 text-sm" />
          <textarea value={page.shortDescription} onChange={(event) => setPage({ ...page, shortDescription: event.target.value })} rows={2} className="w-full rounded-xl border bg-gray-50 p-3 text-sm" />
          <textarea value={page.fullDescription} onChange={(event) => setPage({ ...page, fullDescription: event.target.value })} rows={4} className="w-full rounded-xl border bg-gray-50 p-3 text-sm" />
          <button type="submit" className="min-h-11 rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white">Save page</button>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Member perk</h2>
        <p className="mt-1 text-sm text-gray-600">Only member doctors see this deal in the portal.</p>
        <form className="mt-3 space-y-3" onSubmit={async (event) => {
          event.preventDefault()
          const result = await saveVendorPerk({
            id: data.perkId || undefined,
            title: perk.title,
            description: perk.description,
            code: perk.code,
            redeemUrl: '',
            estValueDollars: 0,
            audience: 'doctor',
            active: true,
            endsAt: '',
            pledged: true,
          })
          setNote('error' in result ? result.error : 'Perk saved.')
        }}>
          <input value={perk.title} onChange={(event) => setPerk({ ...perk, title: event.target.value })} placeholder="Member deal" className="min-h-11 w-full rounded-xl border bg-gray-50 px-3 text-sm" />
          <textarea value={perk.description} onChange={(event) => setPerk({ ...perk, description: event.target.value })} rows={2} className="w-full rounded-xl border bg-gray-50 p-3 text-sm" />
          <input value={perk.code} onChange={(event) => setPerk({ ...perk, code: event.target.value })} placeholder="Member code" className="min-h-11 w-full rounded-xl border bg-gray-50 px-3 text-sm" />
          <button type="submit" className="min-h-11 rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white">Save perk</button>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Your schedule</h2>
        {data.deliverables.length === 0 ? <p className="mt-2 text-sm text-gray-500">Dr. Ray will add the items in your plan here, such as the monthly email listing, social posts, Live spot, demo, and quarterly summary.</p> : (
          <ul className="mt-3 space-y-2">
            {data.deliverables.map((item) => (
              <li key={item.id} className="rounded-xl bg-[#F5F3EF] p-3 text-sm">
                <p className="font-bold">{partnerDeliverableLabel(item.kind)}</p>
                <p>{item.periodLabel}{item.scheduledFor ? ` · ${item.scheduledFor}` : ''} · {item.status}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {infoRequests}

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Demo and lecture assets</h2>
        {data.events.length === 0 ? <p className="mt-2 text-sm text-gray-500">When a demo or lecture is scheduled, you can add the replay link here.</p> : (
          <ul className="mt-3 space-y-4">
            {data.events.map((event) => (
              <li key={event.id}>
                <AssetForm event={event} onNote={setNote} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-4">
      <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{label}</p>
      <p className="text-2xl font-black">{value.toLocaleString()}</p>
    </div>
  )
}

function AssetForm({ event, onNote }: { event: PartnerEventView; onNote: (note: string) => void }) {
  const [replayUrl, setReplayUrl] = useState(event.replayUrl || '')
  const [assetUrl, setAssetUrl] = useState(event.assetUrl || '')
  return (
    <form className="space-y-2 rounded-xl bg-[#F5F3EF] p-3" onSubmit={async (formEvent) => {
      formEvent.preventDefault()
      const result = await savePartnerAsset({ eventId: event.id, replayUrl, assetUrl })
      onNote('error' in result ? result.error : 'Replay saved.')
    }}>
      <p className="text-sm font-bold">{partnerEventKindLabel(event.kind)}: {event.title}</p>
      <input value={replayUrl} onChange={(e) => setReplayUrl(e.target.value)} placeholder="Replay URL" className="min-h-11 w-full rounded-xl border bg-white px-3 text-sm" />
      <input value={assetUrl} onChange={(e) => setAssetUrl(e.target.value)} placeholder="Slide or file URL" className="min-h-11 w-full rounded-xl border bg-white px-3 text-sm" />
      <button type="submit" className="min-h-11 rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white">Save assets</button>
    </form>
  )
}
