'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore, useTransition } from 'react'
import { searchDoctorsToShare, type ShareDoctorHit } from '@/app/(public)/tv/share-actions'
import { patientShareMessage, smsHref, type PatientShareMode, type ShareChannel } from '@/lib/tv/patient-share'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(area)
      return ok
    } catch {
      return false
    }
  }
}

function noSubscribe() {
  return () => {}
}

function Hit({ doctor, mode }: { doctor: ShareDoctorHit; mode: PatientShareMode }) {
  const agent = useSyncExternalStore(noSubscribe, () => navigator.userAgent || '', () => '')
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === 'function', () => false)
  const [copied, setCopied] = useState(false)
  const message = (channel: ShareChannel) => patientShareMessage(doctor, mode, channel)

  async function copy() {
    if (!(await copyText(message('copy')))) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2500)
  }

  async function share() {
    try {
      await navigator.share({ text: message('share') })
    } catch {
      // They closed the share sheet. Nothing to do.
    }
  }

  const button = 'inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-xl px-3 text-base font-extrabold'
  return (
    <li className="rounded-2xl border-2 border-neuro-navy/10 bg-white p-4">
      <p className="text-lg font-black text-neuro-navy">{doctor.name}</p>
      {doctor.clinic && doctor.clinic.toLowerCase() !== doctor.name.toLowerCase() ? <p className="text-neuro-gray">{doctor.clinic}</p> : null}
      {doctor.place ? <p className="text-sm text-neuro-gray">{doctor.place}</p> : null}
      <p className="mt-3 rounded-xl bg-neuro-cream p-3 text-sm leading-snug text-neuro-navy">{message('copy').replace(/\?utm_[^\s]*$/, '')}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={smsHref(message('sms'), agent)} className={`${button} bg-neuro-navy text-white`}>
          Text it
        </a>
        {canShare ? (
          <button type="button" onClick={share} className={`${button} border-2 border-neuro-navy bg-white text-neuro-navy`}>
            Share
          </button>
        ) : null}
        <button type="button" onClick={copy} aria-live="polite" className={`${button} border-2 border-neuro-navy bg-white text-neuro-navy`}>
          {copied ? 'Copied' : 'Copy message'}
        </button>
      </div>
      <Link href={`/directory/${doctor.slug}`} className="mt-3 inline-block text-sm font-bold text-neuro-orange-ink underline">
        See their profile first
      </Link>
    </li>
  )
}

export function DoctorSharePicker({ mode }: { mode: PatientShareMode }) {
  const [text, setText] = useState('')
  const [doctors, setDoctors] = useState<ShareDoctorHit[]>([])
  const [note, setNote] = useState('')
  const [searched, setSearched] = useState(false)
  const [pending, start] = useTransition()

  const placeholder = mode === 'mine' ? 'Doctor, practice or city' : 'Their city or state'
  const label = mode === 'mine' ? 'Find your chiropractor' : 'Where do they live?'

  function search() {
    const query = text.trim()
    if (query.length < 2) return
    start(async () => {
      const result = await searchDoctorsToShare(query)
      setDoctors(result.doctors)
      setNote(result.note)
      setSearched(true)
    })
  }

  return (
    <section aria-labelledby="share-search">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          search()
        }}
        className="mt-6"
      >
        <label id="share-search" htmlFor="share-query" className="block text-base font-extrabold text-neuro-navy">
          {label}
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="share-query"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={placeholder}
            enterKeyHint="search"
            autoComplete="off"
            className="h-14 min-w-0 flex-1 rounded-xl border-2 border-neuro-navy/20 bg-white px-4 text-[16px] text-neuro-navy"
          />
          <button type="submit" disabled={pending || text.trim().length < 2} className="h-14 rounded-xl bg-neuro-orange-ink px-6 text-base font-extrabold text-white disabled:opacity-60">
            {pending ? 'Searching' : 'Search'}
          </button>
        </div>
      </form>

      {searched && doctors.length === 0 ? (
        <div className="mt-5 rounded-2xl bg-white p-4 text-neuro-navy">
          <p>{note}</p>
          <Link href="/directory" className="mt-2 inline-block font-bold text-neuro-orange-ink underline">
            Browse every NeuroChiro doctor
          </Link>
        </div>
      ) : null}

      {doctors.length > 0 ? (
        <>
          <p className="mt-5 text-sm text-neuro-gray">{mode === 'mine' ? 'Tap your doctor, then send.' : 'Pick a doctor, then send it to your friend or family member.'}</p>
          <ul className="mt-2 space-y-3">
            {doctors.map((doctor) => (
              <Hit key={doctor.slug} doctor={doctor} mode={mode} />
            ))}
          </ul>
        </>
      ) : null}
    </section>
  )
}
