'use client'

import { useEffect, useState, useTransition } from 'react'
import { deleteTvWifiPassword, revealTvWifiPassword } from './actions'

const SHOW_SECONDS = 30

/** Reveal and delete buttons for an office's stored WiFi password. The password is fetched on click and hidden again after 30 seconds. */
export function WifiControls({ id, hasPassword }: { id: string; hasPassword: boolean }) {
  const [password, setPassword] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deleted, setDeleted] = useState(false)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (password === null) return
    const timer = setTimeout(() => setPassword(null), SHOW_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [password])

  if (!hasPassword || deleted) return null
  const button = 'min-h-9 rounded-lg border border-white/10 px-3 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-60'
  return (
    <div className="mt-2 space-y-2">
      {password !== null ? (
        <p className="break-all rounded-lg bg-black/40 px-3 py-2 font-mono text-sm text-white" data-testid="wifi-password">{password}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {password === null ? (
          <button
            type="button"
            disabled={isPending}
            className={button}
            onClick={() => {
              setError(null)
              startTransition(async () => {
                const result = await revealTvWifiPassword(id)
                if (result.ok) setPassword(result.password)
                else setError(result.error)
              })
            }}
          >
            Reveal password
          </button>
        ) : (
          <button type="button" className={button} onClick={() => setPassword(null)}>Hide password</button>
        )}
        <button
          type="button"
          disabled={isPending}
          className={`${button} text-red-300`}
          onClick={() => {
            if (!window.confirm('Delete the stored WiFi password for this office? This cannot be undone.')) return
            setError(null)
            startTransition(async () => {
              const result = await deleteTvWifiPassword(id)
              if (result.ok) {
                setPassword(null)
                setDeleted(true)
              } else setError(result.error || 'Could not delete.')
            })
          }}
        >
          Delete WiFi password
        </button>
      </div>
      {password !== null ? <p className="text-xs text-gray-500">Hides itself after {SHOW_SECONDS} seconds.</p> : null}
      {error ? <p role="alert" className="text-xs text-red-300">{error}</p> : null}
    </div>
  )
}
