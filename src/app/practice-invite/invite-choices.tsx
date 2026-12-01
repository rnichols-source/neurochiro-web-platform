'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { acceptPracticeInvite, claimForViewer, declinePracticeInvite, stopPracticeInviteEmails } from './actions'

export function InviteChoices({ consents, initialChoice, consentRecorded, signedInEmail }: {
  consents: { key: string; label: string }[]
  initialChoice: 'decline' | 'stop' | null
  consentRecorded: boolean
  signedInEmail: string | null
}) {
  const router = useRouter()
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [pending, start] = useTransition()
  const all = consents.every((c) => checks[c.key])

  if (done) return <p className="rounded-xl bg-[#DCF1EE] p-4 text-[15px] font-bold text-[#0A6159]" role="status">{done}</p>

  function finish(res: { ok: true; next?: string; message?: string } | { ok: false; error: string }) {
    if (!res.ok) { setError(res.error); return }
    if (res.next) { router.push(res.next); return }
    if (res.message) setDone(res.message)
  }

  if (initialChoice) {
    return (
      <div className="grid gap-3 rounded-xl bg-[#F5F3EF] p-4">
        <p className="text-[15px]">{initialChoice === 'decline' ? 'Not interested? We will delete your information and not contact you again.' : 'Stop invitation emails? We will also delete your information.'}</p>
        <button type="button" disabled={pending} onClick={() => start(async () => finish(initialChoice === 'decline' ? await declinePracticeInvite() : await stopPracticeInviteEmails()))} className="min-h-12 rounded-xl bg-[#1E2D3B] px-5 font-bold text-white">
          {initialChoice === 'decline' ? 'Yes, delete my information' : 'Stop emails'}
        </button>
        {error ? <p className="text-[14px] font-bold text-[#B01E1E]" role="alert">{error}</p> : null}
      </div>
    )
  }

  if (consentRecorded && signedInEmail) {
    return (
      <div className="grid gap-3">
        <p className="text-[15px]">Signed in as {signedInEmail}. Link this account to finish.</p>
        <button type="button" disabled={pending} onClick={() => start(async () => finish(await claimForViewer()))} className="min-h-12 rounded-xl bg-[#D66829] px-5 text-[16px] font-extrabold text-white">Finish joining</button>
        {error ? <p className="text-[14px] font-bold text-[#B01E1E]" role="alert">{error}</p> : null}
      </div>
    )
  }

  return (
    <div className="grid gap-3">
      {consents.map((c) => (
        <label key={c.key} className="flex gap-3 text-[15px]">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={Boolean(checks[c.key])} onChange={(e) => setChecks({ ...checks, [c.key]: e.target.checked })} />
          <span>{c.label}</span>
        </label>
      ))}
      {error ? <p className="text-[14px] font-bold text-[#B01E1E]" role="alert">{error}</p> : null}
      <button type="button" disabled={!all || pending} onClick={() => start(async () => finish(await acceptPracticeInvite(checks)))} className="min-h-12 rounded-xl bg-[#D66829] px-5 text-[16px] font-extrabold text-white disabled:opacity-40">
        {signedInEmail ? 'Join and link my account' : 'Continue to create my account'}
      </button>
      <button type="button" disabled={pending} onClick={() => start(async () => finish(await declinePracticeInvite()))} className="min-h-11 text-[14px] font-bold text-[#5b6773] underline">No thanks, delete my information</button>
    </div>
  )
}
