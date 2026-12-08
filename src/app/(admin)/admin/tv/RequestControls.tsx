'use client'

import { useState, useTransition } from 'react'
import type { TvRequestStatus } from '@/lib/tv/requests'
import { saveTvText, setTvRequestStatus } from './actions'

const NEXT: Array<[TvRequestStatus, string]> = [
  ['approved', 'Approve'],
  ['needs_changes', 'Needs changes'],
  ['live', 'Live in Yodeck'],
  ['declined', 'Decline'],
]

export function RequestControls({ id, status }: { id: string; status: TvRequestStatus }) {
  const [current, setCurrent] = useState(status)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  return (
    <div className="space-y-2">
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note to the office (optional)" className="min-h-9 w-full rounded-lg border border-white/10 bg-white/5 px-2 text-xs text-white" />
      <div className="flex flex-wrap gap-2">
        {NEXT.map(([s, text]) => (
          <button
            key={s}
            type="button"
            disabled={isPending || current === s}
            onClick={() => {
              setError(null)
              startTransition(async () => {
                const result = await setTvRequestStatus(id, s, note)
                if (result.ok) setCurrent(s)
                else setError(result.error || 'Could not save.')
              })
            }}
            className={`min-h-9 rounded-full px-3 text-xs font-bold ${current === s ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-gray-200 hover:bg-white/20'} disabled:opacity-60`}
          >
            {text}
          </button>
        ))}
      </div>
      {error ? <p className="text-xs text-red-300">{error}</p> : null}
    </div>
  )
}

export function TextSetting({ id, field, initial, placeholder }: { id: string; field: 'tracking_url' | 'yodeck_playlist'; initial: string; placeholder: string }) {
  const [value, setValue] = useState(initial)
  const [state, setState] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  return (
    <span className="mt-1 flex flex-col gap-1">
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          if (value === initial) return
          startTransition(async () => {
            const result = await saveTvText(id, field, value)
            setState(result.ok ? 'Saved' : result.error || 'Could not save.')
          })
        }}
        disabled={isPending}
        className="min-h-8 w-44 rounded-lg border border-white/10 bg-white/5 px-2 text-xs text-white"
      />
      {state ? <span className="text-xs text-gray-400">{state}</span> : null}
    </span>
  )
}
