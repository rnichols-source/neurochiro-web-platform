'use client'

import { useState, useTransition } from 'react'
import { openTvBilling } from './actions'

export function ManageButtons({ token, canCancel }: { token: string; canCancel: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function go(mode: 'manage' | 'cancel') {
    setError(null)
    startTransition(async () => {
      const result = await openTvBilling(token, mode)
      if ('url' in result) window.location.assign(result.url)
      else setError(result.error)
    })
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" disabled={isPending} onClick={() => go('manage')} className="min-h-12 rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink disabled:opacity-60">
          Update card or see invoices
        </button>
        {canCancel ? (
          <button type="button" disabled={isPending} onClick={() => go('cancel')} className="min-h-12 rounded-xl border border-neuro-navy/20 px-6 text-base font-bold text-neuro-navy hover:bg-neuro-navy/5 disabled:opacity-60">
            Cancel my subscription
          </button>
        ) : null}
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-bold text-red-700">{error}</p> : null}
    </div>
  )
}
