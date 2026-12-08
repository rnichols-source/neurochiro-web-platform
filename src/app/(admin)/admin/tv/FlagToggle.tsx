'use client'

import { useState, useTransition } from 'react'
import { toggleTvFlag } from './actions'

export function FlagToggle({ id, flag, initial, label }: { id: string; flag: 'shipped' | 'yodeck_paired'; initial: boolean; label: string }) {
  const [on, setOn] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={isPending}
        onClick={() => {
          const next = !on
          setOn(next)
          setError(null)
          startTransition(async () => {
            const result = await toggleTvFlag(id, flag, next)
            if (!result.ok) {
              setOn(!next)
              setError(result.error || 'Could not save.')
            }
          })
        }}
        className={`min-h-9 rounded-full px-3 text-xs font-bold ${on ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-gray-300'} disabled:opacity-60`}
      >
        {on ? 'Yes' : 'No'}
      </button>
      {error ? <span className="text-xs text-red-300">{error}</span> : null}
    </span>
  )
}
