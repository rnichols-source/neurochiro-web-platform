'use client'

import { useState, useTransition } from 'react'
import { mintCodesForOffice } from './actions'

export function MintButton({ id, has }: { id: string; has: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          setError(null)
          startTransition(async () => {
            const result = await mintCodesForOffice(id)
            if (!result.ok) setError(result.error || 'Could not save.')
          })
        }}
        className="min-h-9 rounded-lg border border-white/10 px-3 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-60"
      >
        {has ? 'Add missing codes' : 'Make codes'}
      </button>
      {error ? <span className="text-xs text-red-300">{error}</span> : null}
    </span>
  )
}
