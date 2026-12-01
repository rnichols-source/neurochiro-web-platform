'use client'

import { useState, useTransition } from 'react'
import { SIGN_CONFIRMATIONS } from '@/lib/patient-import/agreement'
import { signPracticeAgreement } from './actions'

export function SignForm({ disabled, clinicName, signerEmail }: { disabled: boolean; clinicName: string; signerEmail: string }) {
  const [legal, setLegal] = useState('')
  const [name, setName] = useState('')
  const [title, setTitle] = useState('Owner')
  const [covered, setCovered] = useState('')
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [pending, start] = useTransition()
  const allChecked = SIGN_CONFIRMATIONS.every((c) => checks[c.key])
  const canSubmit = !disabled && !pending && legal.trim() && name.trim() && title.trim() && covered && allChecked

  return (
    <form
      className="grid gap-3 rounded-2xl bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault()
        setError('')
        start(async () => {
          const res = await signPracticeAgreement({ practiceLegalName: legal, signerName: name, signerTitle: title, coveredEntity: covered, confirmations: checks })
          if (res.ok) setDone(res.message || 'Signed.')
          else setError(res.error)
        })
      }}
    >
      <h2 className="text-[18px] font-extrabold text-[#15202B]">Sign for {clinicName}</h2>
      <label className="grid gap-1 text-[14px] font-bold text-[#15202B]">Practice legal name
        <input value={legal} onChange={(e) => setLegal(e.target.value)} className="min-h-11 rounded-xl border border-[#C9D1DA] px-3 font-normal" placeholder="For example, Peak Family Chiropractic LLC" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-[14px] font-bold text-[#15202B]">Your full name
          <input value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 rounded-xl border border-[#C9D1DA] px-3 font-normal" autoComplete="name" />
        </label>
        <label className="grid gap-1 text-[14px] font-bold text-[#15202B]">Your title
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-11 rounded-xl border border-[#C9D1DA] px-3 font-normal" />
        </label>
      </div>
      <fieldset className="grid gap-1 text-[14px] text-[#15202B]">
        <legend className="font-bold">Is your office a HIPAA covered entity? (It is if you bill any health plan electronically.)</legend>
        <div className="flex flex-wrap gap-4">
          {[['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']].map(([v, l]) => (
            <label key={v} className="flex min-h-11 items-center gap-2"><input type="radio" name="covered" value={v} checked={covered === v} onChange={() => setCovered(v)} />{l}</label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2">
        {SIGN_CONFIRMATIONS.map((c) => (
          <label key={c.key} className="flex gap-3 text-[14px] text-[#15202B]">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={Boolean(checks[c.key])} onChange={(e) => setChecks({ ...checks, [c.key]: e.target.checked })} />
            <span>{c.label}</span>
          </label>
        ))}
      </div>
      <p className="text-[13px] text-[#5b6773]">Clicking the button is your electronic signature. We save your name, title, the time, your IP address, and your browser with a fingerprint of this exact text, then email the signed PDF to {signerEmail || 'you'} and to NeuroChiro.</p>
      {error ? <p className="text-[14px] font-bold text-[#B01E1E]" role="alert">{error}</p> : null}
      {done ? <p className="text-[14px] font-bold text-[#0A6159]" role="status">{done}</p> : null}
      <button type="submit" disabled={!canSubmit} className="min-h-12 rounded-xl bg-[#D66829] px-5 text-[16px] font-extrabold text-white disabled:opacity-40">
        {pending ? 'Signing...' : 'I agree and sign'}
      </button>
    </form>
  )
}
