import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ManageButtons } from './ManageButtons'
import { BILLING_LABEL, TIER_LABEL } from '@/lib/tv/plans'
import { tvByToken } from '@/lib/tv/store'
import { isPrepayPeriod, TV_PLAN_START_LABEL } from '@/lib/tv/prepay'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Your NeuroChiro TV billing | NeuroChiro', robots: { index: false, follow: false } }

export default async function TvManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const row = await tvByToken(token)
  if (!row) notFound()
  const canceled = row.status === 'canceled'
  const prelaunch = isPrepayPeriod()
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 pb-20 pt-28">
      <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">NeuroChiro TV</p>
      <h1 className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">Your billing</h1>
      <p className="mt-3 text-gray-700">
        {row.practiceName ? `${row.practiceName}: ` : ''}
        <strong>{TIER_LABEL[row.tier]}</strong>, {BILLING_LABEL[row.billing].toLowerCase()}, {row.screens} TV{row.screens === 1 ? '' : 's'}.
      </p>
      <div className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        {canceled ? (
          <p className="text-gray-700">This subscription is canceled. Your screen keeps playing through the period you already paid for. Want to come back? <Link href="/tv#pricing" className="font-bold text-neuro-orange-ink underline">See plans</Link>.</p>
        ) : (
          <>
            <p className="text-gray-700">Change your card, see your invoices, or cancel. It takes a minute and you do not need to email anyone.</p>
            <div className="mt-5">
              <ManageButtons token={token} canCancel={Boolean(row.subscriptionId)} prelaunch={prelaunch} />
            </div>
            <p className="mt-5 text-sm text-gray-500">
              {prelaunch
                ? `Your plan starts ${TV_PLAN_START_LABEL}. Cancel before then for a full refund of everything you paid, including the one-time fee.`
                : 'If you cancel a monthly plan, your screen keeps running through the month you paid for. An annual plan runs through the year you paid for.'}
            </p>
          </>
        )}
      </div>
      <p className="mt-6 text-sm text-gray-600">Something else? Reply to any NeuroChiro TV email.</p>
    </main>
  )
}
