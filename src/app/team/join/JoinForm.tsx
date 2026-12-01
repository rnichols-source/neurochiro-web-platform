'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { MIN_PASSWORD } from '@/lib/team/permissions'
import { joinSignedIn, joinWithNewLogin } from './actions'

export default function JoinForm({
  token,
  email,
  name: invitedName,
  signedInEmail,
}: {
  token: string
  email: string
  name: string | null
  signedInEmail: string | null
}) {
  const [name, setName] = useState(invitedName || '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [needsSignIn, setNeedsSignIn] = useState(false)
  const [pending, start] = useTransition()
  const back = `/team/join?token=${encodeURIComponent(token)}`
  const loginHref = `/login?next=${encodeURIComponent(back)}`

  function go(next: string) {
    window.location.href = next
  }

  if (signedInEmail && signedInEmail !== email.toLowerCase()) {
    return (
      <div className="mt-5 space-y-3">
        <p className="text-[15px] text-[#5b6773]">You are signed in as {signedInEmail}. Sign out, then open this link again.</p>
        <button
          type="button"
          className="min-h-11 w-full rounded-xl bg-[#1E2D3B] px-4 text-[15px] font-extrabold text-white"
          onClick={() => createClient().auth.signOut().then(() => window.location.reload())}
        >
          Sign out
        </button>
      </div>
    )
  }

  if (signedInEmail) {
    return (
      <div className="mt-5 space-y-3">
        <button
          type="button"
          disabled={pending}
          className="min-h-11 w-full rounded-xl bg-[#D66829] px-4 text-[15px] font-extrabold text-white"
          onClick={() => start(async () => {
            setError(null)
            const result = await joinSignedIn(token)
            if (result.ok) go(result.next)
            else setError(result.error)
          })}
        >
          {pending ? 'Joining…' : 'Join the team'}
        </button>
        {error ? <p role="alert" className="text-sm font-bold text-[#c0362c]">{error}</p> : null}
      </div>
    )
  }

  if (needsSignIn) {
    return (
      <div className="mt-5 space-y-3">
        <p className="text-[15px] text-[#5b6773]">{error}</p>
        <Link href={loginHref} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#1E2D3B] px-4 text-[15px] font-extrabold text-white">Sign in</Link>
      </div>
    )
  }

  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        if (password !== confirm) {
          setError('The passwords do not match.')
          return
        }
        start(async () => {
          const result = await joinWithNewLogin({ token, name, password })
          if (result.ok) go(result.next)
          else {
            setError(result.error)
            if (result.needsSignIn) setNeedsSignIn(true)
          }
        })
      }}
    >
      <label className="block text-sm font-bold text-[#5b6773]">
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="mt-1 w-full min-h-11 rounded-lg border border-[#E7E2D8] px-3 text-base text-[#1E2D3B]" />
      </label>
      <label className="block text-sm font-bold text-[#5b6773]">
        Choose a password
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={MIN_PASSWORD} className="mt-1 w-full min-h-11 rounded-lg border border-[#E7E2D8] px-3 text-base text-[#1E2D3B]" />
      </label>
      <label className="block text-sm font-bold text-[#5b6773]">
        Type it again
        <input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" minLength={MIN_PASSWORD} className="mt-1 w-full min-h-11 rounded-lg border border-[#E7E2D8] px-3 text-base text-[#1E2D3B]" />
      </label>
      <p className="text-sm text-[#5b6773]">At least {MIN_PASSWORD} characters.</p>
      <button type="submit" disabled={pending} className="min-h-11 w-full rounded-xl bg-[#D66829] px-4 text-[15px] font-extrabold text-white">
        {pending ? 'Setting up…' : 'Set up my login'}
      </button>
      {error ? <p role="alert" className="text-sm font-bold text-[#c0362c]">{error}</p> : null}
      <p className="text-sm text-[#5b6773]">Already use NeuroChiro with this email? <Link href={loginHref} className="font-bold text-[#D66829]">Sign in instead</Link></p>
    </form>
  )
}
