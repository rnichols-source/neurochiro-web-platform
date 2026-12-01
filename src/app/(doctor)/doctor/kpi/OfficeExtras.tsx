'use client'

import { useState } from 'react'
import Link from 'next/link'
import { weekdayName } from '@/lib/kpi/calendar'
import type { OfficeMember } from '@/lib/kpi/types'

const DAYS = [1, 2, 3, 4, 5, 6, 0]

export default function OfficeExtras({
  openWeekdays,
  closedDates,
  isOwner,
  members,
  onSaveWeekdays,
  onAddClosed,
  onRemoveClosed,
}: {
  openWeekdays: number[]
  closedDates: string[]
  isOwner: boolean
  members: OfficeMember[]
  onSaveWeekdays: (days: number[]) => Promise<{ ok: boolean; error?: string }>
  onAddClosed: (date: string, note: string) => Promise<{ ok: boolean; error?: string }>
  onRemoveClosed: (date: string) => Promise<{ ok: boolean; error?: string }>
}) {
  const [days, setDays] = useState(openWeekdays)
  const [closedOn, setClosedOn] = useState('')
  const [note, setNote] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!isOwner) {
    return (
      <section className="rounded-2xl border border-portal-border bg-white p-4">
        <p className="text-sm text-portal-ink-2">You can enter and view this office’s numbers. The doctor sets the goals and the closed days.</p>
      </section>
    )
  }

  return (
    <div className="space-y-4" data-testid="kpi-office">
      <section className="rounded-2xl border border-portal-border bg-white p-4 space-y-3">
        <h2 className="font-bold text-portal-ink">Days the office is open</h2>
        <p className="text-sm text-portal-ink-2">Closed days are left out of goals, streaks, and averages. A day you open anyway still counts in the totals if you enter numbers.</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((day) => {
            const on = days.includes(day)
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setDays((current) => {
                    if (current.includes(day)) return current.filter((item) => item !== day)
                    return [...current, day].sort((a, b) => a - b)
                  })
                }}
                className={`min-h-11 min-w-11 rounded-lg px-3 text-sm font-bold ${on ? 'bg-portal-accent text-white' : 'bg-portal-surface text-portal-ink'}`}
              >
                {weekdayName(day)}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="min-h-11 rounded-lg bg-portal-ink px-4 text-sm font-bold text-white"
          onClick={async () => {
            setError(null)
            setMessage(null)
            if (days.length === 0) {
              setError('Leave at least one day open.')
              return
            }
            const result = await onSaveWeekdays(days)
            if (!result.ok) setError(result.error || 'Could not save the open days.')
            else setMessage('Open days saved')
          }}
        >
          Save open days
        </button>
        <label className="block text-sm font-bold text-portal-ink-2">
          Mark a date closed
          <input type="date" value={closedOn} onChange={(event) => setClosedOn(event.target.value)} className="mt-1 w-full min-h-11 rounded-lg border border-portal-border px-3 text-base text-portal-ink" />
        </label>
        <label className="block text-sm font-bold text-portal-ink-2">
          Note, if you want one
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Holiday" className="mt-1 w-full min-h-11 rounded-lg border border-portal-border px-3 text-base text-portal-ink" />
        </label>
        <button
          type="button"
          className="min-h-11 rounded-lg border border-portal-border px-4 text-sm font-bold text-portal-ink"
          onClick={async () => {
            setError(null)
            setMessage(null)
            const result = await onAddClosed(closedOn, note)
            if (!result.ok) setError(result.error || 'Could not mark that day closed.')
            else {
              setClosedOn('')
              setNote('')
              setMessage('Day marked closed')
            }
          }}
        >
          Add closed day
        </button>
        {closedDates.length === 0 ? <p className="text-sm text-portal-muted">No extra closed dates.</p> : (
          <ul className="space-y-2">
            {closedDates.map((date) => (
              <li key={date} className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-portal-ink">{date}</span>
                <button type="button" className="min-h-11 px-3 text-sm font-bold text-portal-accent" onClick={() => onRemoveClosed(date)}>Reopen</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-2xl border border-portal-border bg-white p-4 space-y-3" data-testid="kpi-team">
        <h2 className="font-bold text-portal-ink">Office team</h2>
        <p className="text-sm text-portal-ink-2">
          {members.filter((member) => member.status !== 'removed').length === 0
            ? 'Give your front desk or associate their own login. You choose what each person can open.'
            : `${members.filter((member) => member.status === 'active').length} signed in, ${members.filter((member) => member.status === 'invited').length} invited.`}
        </p>
        <Link href="/doctor/team" className="inline-flex min-h-11 items-center rounded-lg bg-portal-accent px-4 text-sm font-bold text-white">
          Open team logins
        </Link>
      </section>
      {message ? <p className="rounded-lg bg-portal-success-bg px-3 py-2 text-sm font-bold text-portal-success" role="status">{message}</p> : null}
      {error ? <p className="rounded-lg bg-portal-danger-bg px-3 py-2 text-sm font-bold text-portal-danger" role="status">{error}</p> : null}
    </div>
  )
}
