'use client'

import { useState, useSyncExternalStore, useTransition } from 'react'
import { findDoctorsToShare, logDoctorShare, type ShareHit } from '@/app/(doctor)/doctor/network/actions'
import { areaShareMessage, doctorShareMessage, smsHref, type ShareChannel } from '@/lib/doctor/share'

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

function ShareButtons({
  message,
  onShared,
  copyLabel = 'Copy message',
}: {
  message: (channel: ShareChannel) => string
  onShared: (channel: ShareChannel) => void
  copyLabel?: string
}) {
  const agent = useSyncExternalStore(noSubscribe, () => navigator.userAgent || '', () => '')
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === 'function', () => false)
  const [copied, setCopied] = useState(false)

  async function copy() {
    const ok = await copyText(message('copy'))
    if (!ok) return
    setCopied(true)
    onShared('copy')
    window.setTimeout(() => setCopied(false), 2000)
  }

  async function share() {
    try {
      await navigator.share({ text: message('share') })
      onShared('share')
    } catch {
      // They closed the share sheet. Nothing to do.
    }
  }

  const button = 'dp-ui inline-flex min-h-11 flex-1 items-center justify-center rounded-xl px-3 text-[14px] font-extrabold'
  return (
    <div className="mt-3 flex gap-2">
      <a href={smsHref(message('sms'), agent)} onClick={() => onShared('sms')} className={`${button} bg-[#7A4A94] text-white`}>
        Text it
      </a>
      <button type="button" onClick={copy} aria-live="polite" className={`${button} border-2 border-[#EFE5F5] bg-white text-[#5C3473]`}>
        {copied ? 'Copied' : copyLabel}
      </button>
      {canShare ? (
        <button type="button" onClick={share} className={`${button} border-2 border-[#EFE5F5] bg-white text-[#5C3473]`}>
          Share
        </button>
      ) : null}
    </div>
  )
}

export function ShareDoctor() {
  const [where, setWhere] = useState('')
  const [searched, setSearched] = useState('')
  const [doctors, setDoctors] = useState<ShareHit[]>([])
  const [choices, setChoices] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [referrer, setReferrer] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function search(next?: string) {
    const place = (next ?? where).trim()
    if (!place) return
    start(async () => {
      const result = await findDoctorsToShare(place)
      setDoctors(result.doctors)
      setChoices(result.choices)
      setNote(result.doctors.length ? '' : [result.label, result.note].filter(Boolean).join(' '))
      setReferrer(result.referrerSlug)
      setSearched(place)
    })
  }

  function logged(doctorId: string | null) {
    return (channel: ShareChannel) => {
      void logDoctorShare({ doctorId, channel, area: searched })
    }
  }

  return (
    <section id="share" className="mt-3 rounded-[24px] border-2 border-[#EFE5F5] bg-white p-4 lg:p-5">
      <h2 className="dp-ui text-[20px] font-extrabold tracking-[-0.02em] text-[#15202B]">Share a doctor</h2>
      <p className="mt-1 text-[14px] leading-snug text-[#5b6773]">Someone you know needs a chiropractor in another town? No name or number needed. Find a NeuroChiro doctor near them, then text or copy the message.</p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          search()
        }}
      >
        <input
          value={where}
          onChange={(event) => setWhere(event.target.value)}
          placeholder="City, state, or zip"
          aria-label="City, state, or zip"
          enterKeyHint="search"
          className="h-12 min-w-0 flex-1 rounded-xl border-2 border-[#EFE5F5] bg-[#FBF9FC] px-3 text-[16px] text-[#15202B]"
        />
        <button type="submit" disabled={pending || !where.trim()} className="dp-ui h-12 rounded-xl bg-[#7A4A94] px-5 text-[15px] font-extrabold text-white disabled:opacity-60">
          {pending ? 'Finding' : 'Find'}
        </button>
      </form>

      {choices.length > 0 && doctors.length === 0 ? (
        <div className="mt-3">
          <p className="text-[13px] text-[#5b6773]">Which one?</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {choices.map((choice) => (
              <button key={choice} type="button" onClick={() => { setWhere(choice); search(choice) }} className="dp-ui min-h-11 rounded-full bg-[#EFE5F5] px-3 text-[13px] font-extrabold text-[#5C3473]">{choice}</button>
            ))}
          </div>
        </div>
      ) : null}

      {doctors.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {doctors.map((doctor) => (
            <li key={doctor.id} className="rounded-[18px] bg-[#F7F4F9] px-3 py-3">
              <p className="dp-ui text-[16px] font-extrabold text-[#15202B]">{doctor.name}</p>
              <p className="text-[13px] text-[#5b6773]">
                {[doctor.clinic && doctor.clinic !== doctor.name ? doctor.clinic : null, doctor.place, doctor.miles != null ? `${Math.round(doctor.miles)} mi` : null].filter(Boolean).join(' · ')}
              </p>
              <ShareButtons message={(channel) => doctorShareMessage(doctor, channel, referrer)} onShared={logged(doctor.id)} />
            </li>
          ))}
        </ul>
      ) : null}

      {doctors.length > 0 ? (
        <p className="mt-3 rounded-xl bg-[#FBF9FC] px-3 py-2 text-[13px] leading-snug text-[#5b6773]">
          <span className="dp-ui font-extrabold text-[#3d4a57]">They get: </span>
          {doctorShareMessage(doctors[0], 'sms', referrer)}
        </p>
      ) : null}

      {searched && !pending && doctors.length === 0 && choices.length === 0 ? (
        <div className="mt-3 rounded-[18px] bg-[#F7F4F9] px-3 py-3">
          <p className="dp-ui text-[15px] font-extrabold text-[#15202B]">No NeuroChiro doctor near {searched} yet</p>
          <p className="mt-1 text-[13px] text-[#5b6773]">{note || 'Send them the search for that area instead. New doctors join every week.'}</p>
          <ShareButtons message={(channel) => areaShareMessage(searched, channel, referrer)} onShared={logged(null)} copyLabel="Copy link" />
        </div>
      ) : null}
    </section>
  )
}
