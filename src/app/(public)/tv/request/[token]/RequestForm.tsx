'use client'

import { useState, useTransition } from 'react'
import { copyProblems, KIND_LABEL, TV_REQUEST_KINDS, type TvRequestKind } from '@/lib/tv/requests'
import { submitTvRequest } from './actions'

const input = 'mt-1 block min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-base text-neuro-navy focus:border-neuro-orange focus:outline-none'
const label = 'block text-sm font-bold text-neuro-navy'

export function RequestForm({ token }: { token: string }) {
  const [kind, setKind] = useState<TvRequestKind>('promo')
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [done, setDone] = useState<{ goLiveDate: string; included: boolean } | null>(null)
  const [isPending, startTransition] = useTransition()

  if (done) {
    return (
      <div role="status" className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        <h2 className="text-2xl font-black text-neuro-navy">Got it. Thank you!</h2>
        <p className="mt-2 text-gray-700">
          Planned to go live {done.goLiveDate}. {done.included ? 'We will email you if anything needs a tweak.' : 'This one is beyond what your plan includes this month, so we will reply with options first.'}
        </p>
        <button type="button" onClick={() => setDone(null)} className="mt-4 min-h-11 rounded-xl border border-neuro-navy/20 px-4 font-bold text-neuro-navy">Send another</button>
      </div>
    )
  }

  return (
    <form
      className="mt-8 space-y-5 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10"
      onChange={(event) => {
        const form = new FormData(event.currentTarget)
        const all = ['title', 'whenText', 'whereText', 'details', 'cta'].map((k) => String(form.get(k) || '')).join(' ')
        const problems = copyProblems(all)
        setWarning(problems.length ? `Heads up: ${problems.join('; ')}.` : null)
      }}
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        const form = new FormData(event.currentTarget)
        startTransition(async () => {
          const result = await submitTvRequest(token, form)
          if (result.ok) setDone({ goLiveDate: result.goLiveDate, included: result.included })
          else setError(result.error)
        })
      }}
    >
      <fieldset>
        <legend className={label}>What is it?</legend>
        <div className="mt-2 grid gap-2">
          {TV_REQUEST_KINDS.map((k) => (
            <label key={k} className="flex min-h-11 items-center gap-3 rounded-xl border border-neuro-navy/15 px-3 text-sm text-neuro-navy">
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
              {KIND_LABEL[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={label}>Title<span className="text-neuro-orange-ink"> *</span>
        <input name="title" required maxLength={80} placeholder="New Patient Week" className={input} />
      </label>
      {kind === 'promo' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Starts
            <input name="startDate" type="date" className={input} />
          </label>
          <label className={label}>Ends<span className="text-neuro-orange-ink"> *</span>
            <input name="endDate" type="date" required className={input} />
          </label>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>When (as it should read)
          <input name="whenText" maxLength={120} placeholder="Jan 11 to Jan 16" className={input} />
        </label>
        <label className={label}>Where
          <input name="whereText" maxLength={120} placeholder="At the front desk" className={input} />
        </label>
      </div>
      <label className={label}>One or two sentences for patients
        <textarea name="details" maxLength={400} rows={3} className={`${input} py-2`} placeholder="Bring a friend or family member for a first visit." />
      </label>
      <label className={label}>How patients join or sign up
        <input name="cta" maxLength={120} placeholder="Ask the front desk to save a spot" className={input} />
      </label>
      <label className={label}>Photo (optional, PNG, JPG or WebP, 3 MB max)
        <input name="photo" type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block text-sm" />
      </label>
      {warning ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{warning}</p> : null}
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
      <button type="submit" disabled={isPending} className="min-h-11 w-full rounded-xl bg-neuro-orange px-4 font-black text-white disabled:opacity-60">
        {isPending ? 'Sending...' : 'Send request'}
      </button>
    </form>
  )
}
