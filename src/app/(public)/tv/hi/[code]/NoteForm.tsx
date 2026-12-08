'use client'

import { useState, useTransition } from 'react'
import { sendTvNote } from './actions'

const input = 'mt-1 block min-h-12 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-base text-neuro-navy focus:border-neuro-orange focus:outline-none'
const label = 'block text-sm font-bold text-neuro-navy'

export function NoteForm({ code, practiceName }: { code: string; practiceName: string }) {
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [startedAt] = useState(() => String(Date.now()))
  const [isPending, startTransition] = useTransition()
  const consentText = `I am asking ${practiceName} to contact me by phone or email about becoming a patient.`

  if (done) {
    return (
      <div role="status" className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        <h2 className="text-2xl font-black text-neuro-navy">Thank you</h2>
        <p className="mt-2 text-gray-700">{practiceName} has your note and will reach out.</p>
      </div>
    )
  }

  return (
    <form
      className="mt-8 space-y-5 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10"
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        const form = new FormData(event.currentTarget)
        startTransition(async () => {
          const result = await sendTvNote(code, form)
          if (result.ok) setDone(true)
          else setError(result.error)
        })
      }}
    >
      <input type="hidden" name="consentText" value={consentText} />
      <input type="hidden" name="startedAt" value={startedAt} />
      <div className="hidden" aria-hidden>
        <label>Leave this empty<input name="_hp" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className={label}>
        Your name
        <input name="name" required autoComplete="name" className={input} />
      </label>
      <label className={label}>
        Phone
        <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" className={input} />
      </label>
      <label className={label}>
        Email (optional)
        <input name="email" type="email" autoComplete="email" className={input} />
      </label>
      <label className={label}>
        What would you like to ask? (optional)
        <textarea name="note" rows={3} maxLength={600} className={`${input} py-2`} />
      </label>
      <label className="flex items-start gap-3 text-sm text-gray-700">
        <input type="checkbox" name="consent" className="mt-1 h-5 w-5 flex-none accent-neuro-orange" />
        <span>{consentText}</span>
      </label>
      {error ? <p role="alert" className="text-sm font-bold text-red-700">{error}</p> : null}
      <button type="submit" disabled={isPending} className="min-h-12 w-full rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink disabled:opacity-60">
        {isPending ? 'Sending...' : 'Send my note'}
      </button>
      <p className="text-xs text-gray-500">This note goes only to {practiceName}. It is not for emergencies. If you need urgent help, call your local emergency number.</p>
    </form>
  )
}
