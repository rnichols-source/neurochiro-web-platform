import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { TIER_LABEL } from '@/lib/tv/plans'
import { requestsForSubscription } from '@/lib/tv/request-store'
import { TV_CHANGES_DEADLINE_DAY, TV_INCLUDED_PER_MONTH, TV_MAX_ACTIVE_PROMOS, TV_PROMO_LEAD_BUSINESS_DAYS, TV_PROMO_MAX_DAYS } from '@/lib/tv/requests'
import { tvByToken } from '@/lib/tv/store'
import { RequestForm } from './RequestForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'NeuroChiro TV request | NeuroChiro', robots: { index: false, follow: false } }

const STATUS_TEXT: Record<string, string> = {
  submitted: 'Received',
  approved: 'Approved',
  needs_changes: 'Needs a change',
  live: 'On screen',
  expired: 'Ended',
  declined: 'Not running',
}

export default async function TvRequestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const row = await tvByToken(token)
  if (!row) notFound()
  const recent = await requestsForSubscription(row.id, 6)
  const included = TV_INCLUDED_PER_MONTH[row.tier]
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 pb-20 pt-28">
      <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">NeuroChiro TV</p>
      <h1 className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">Put something on your screen</h1>
      <p className="mt-3 text-gray-700">
        {row.practiceName || 'Your office'} · {TIER_LABEL[row.tier]} plan.{' '}
        {included > 0
          ? `Your plan includes ${included} request each month. Spotlight and slide changes sent by the ${TV_CHANGES_DEADLINE_DAY}th go live on the 1st. Dated promos need ${TV_PROMO_LEAD_BUSINESS_DAYS} business days and can run up to ${TV_PROMO_MAX_DAYS} days.`
          : `Promo slides are included on the Custom plan. Send your idea anyway and we will reply with options before anything goes live.`}
      </p>
      <p className="mt-2 text-sm text-gray-600">Up to {TV_MAX_ACTIVE_PROMOS} promos can be on screen at once. Every slide is checked so it is right for a waiting room: no claims about curing or treating anything.</p>
      <RequestForm token={token} />
      {recent.length > 0 ? (
        <section className="mt-10 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
          <h2 className="text-lg font-black text-neuro-navy">Your recent requests</h2>
          <ul className="mt-3 divide-y divide-neuro-navy/10 text-sm">
            {recent.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="font-bold text-neuro-navy">{r.title}</span>
                <span className="text-gray-600">{STATUS_TEXT[r.status] || r.status} · goes live {r.goLiveDate}{r.endDate ? `, ends ${r.endDate}` : ''}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  )
}
