'use client'

import { useState, useTransition } from 'react'
import { cancelTvReservation, openTvBilling } from './actions'

export function ManageButtons({ token, canCancel, prelaunch = false }: { token: string; canCancel: boolean; prelaunch?: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [isPending, startTransition] = useTransition()

  function go(mode: 'manage' | 'cancel') {
    setError(null)
    startTransition(async () => {
      const result = await openTvBilling(token, mode)
      if ('url' in result) window.location.assign(result.url)
      else setError(result.error)
    })
  }

  function refund() {
    setError(null)
    startTransition(async () => {
      const result = await cancelTvReservation(token)
      if ('ok' in result) {
        setDone(`Your reservation is canceled and $${(result.refundedCents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })} is on its way back to your card. Refunds usually show in 5 to 10 business days.`)
        setConfirming(false)
      } else setError(result.error)
    })
  }

  if (done) return <p role="status" className="text-sm font-bold text-neuro-navy">{done}</p>

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" disabled={isPending} onClick={() => go('manage')} className="min-h-12 rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink disabled:opacity-60">
          Update card or see invoices
        </button>
        {canCancel && !prelaunch ? (
          <button type="button" disabled={isPending} onClick={() => go('cancel')} className="min-h-12 rounded-xl border border-neuro-navy/20 px-6 text-base font-bold text-neuro-navy hover:bg-neuro-navy/5 disabled:opacity-60">
            Cancel my subscription
          </button>
        ) : null}
        {canCancel && prelaunch && !confirming ? (
          <button type="button" disabled={isPending} onClick={() => setConfirming(true)} className="min-h-12 rounded-xl border border-neuro-navy/20 px-6 text-base font-bold text-neuro-navy hover:bg-neuro-navy/5 disabled:opacity-60" data-tv-refund>
            Cancel for a full refund
          </button>
        ) : null}
      </div>
      {canCancel && prelaunch && confirming ? (
        <div className="mt-4 rounded-2xl bg-neuro-cream p-4 text-sm text-neuro-navy">
          <p className="font-bold">Cancel your reservation and refund everything you paid?</p>
          <p className="mt-1">Your plan has not started yet, so you get a full refund, including the one-time fee. This cannot be undone, and your founding spot goes back to the pool.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button type="button" disabled={isPending} onClick={refund} className="min-h-11 rounded-xl bg-neuro-navy px-4 font-bold text-white disabled:opacity-60">{isPending ? 'Canceling...' : 'Yes, cancel and refund'}</button>
            <button type="button" disabled={isPending} onClick={() => setConfirming(false)} className="min-h-11 rounded-xl border border-neuro-navy/20 px-4 font-bold">Keep my spot</button>
          </div>
        </div>
      ) : null}
      {error ? <p role="alert" className="mt-3 text-sm font-bold text-red-700">{error}</p> : null}
    </div>
  )
}
