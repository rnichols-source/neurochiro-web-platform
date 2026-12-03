'use client'

import { useRef, useState } from 'react'
import { markVideoWatched } from './actions'
import { reachedWatchedPoint } from '@/lib/onboarding-videos/logic'

type Part = { part: number; title: string; url: string | null }

export default function WelcomeVideos({
  parts,
  initialCompleted,
  canSave,
}: {
  parts: Part[]
  initialCompleted: number[]
  canSave: boolean
}) {
  const [done, setDone] = useState<number[]>(initialCompleted)
  const [open, setOpen] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const saving = useRef<Set<number>>(new Set())
  const hosted = parts.some((item) => item.url)
  const allDone = parts.every((item) => done.includes(item.part))

  async function save(part: number) {
    if (!canSave || done.includes(part) || saving.current.has(part)) return
    saving.current.add(part)
    try {
      const result = await markVideoWatched(part)
      if (result.ok) {
        setDone(result.completed)
        setMessage('')
        if (result.email === 'sent' && result.sms === 'sent') setMessage('That was the last one. Check your email and your texts for your two interview links.')
        else if (result.email === 'sent') setMessage('That was the last one. Check your email for your two interview links.')
        else if (result.sms === 'sent') setMessage('That was the last one. Check your texts for your two interview links.')
      } else {
        setMessage(result.error)
      }
    } catch {
      setMessage('Could not save your progress. Try again.')
    } finally {
      saving.current.delete(part)
    }
  }

  return (
    <div className="space-y-4">
      {!hosted ? (
        <p className="bg-white border border-portal-border rounded-xl p-4 text-sm" role="status">
          The videos are being added. Check back soon.
        </p>
      ) : null}
      {allDone ? (
        <p className="bg-white border border-portal-border rounded-xl p-4 text-sm font-bold" role="status">
          You finished all of the onboarding videos. Your two interview links are in your email, and in a text if you have text alerts on.
        </p>
      ) : null}
      {message ? <p className="text-sm text-portal-ink-2" role="status">{message}</p> : null}
      <ol className="space-y-3">
        {parts.map((item) => {
          const watched = done.includes(item.part)
          const isOpen = open === item.part
          return (
            <li key={item.part} className="bg-white border border-portal-border rounded-xl p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-portal-accent text-sm font-bold text-white" aria-hidden="true">{item.part}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">{`Part ${item.part}. ${item.title}`}</h2>
                  <p className="text-sm text-portal-ink-2">{watched ? 'Watched' : 'Not watched yet'}</p>
                </div>
                <button
                  type="button"
                  disabled={!item.url}
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : item.part)}
                  className="min-h-11 px-4 rounded-lg bg-portal-accent text-white text-sm font-bold disabled:opacity-50"
                >
                  {isOpen ? 'Hide video' : watched ? 'Watch again' : 'Watch'}
                </button>
              </div>
              {isOpen && item.url ? (
                <video
                  className="mt-3 w-full rounded-lg bg-black"
                  src={item.url}
                  controls
                  playsInline
                  preload="metadata"
                  onTimeUpdate={(event) => {
                    const el = event.currentTarget
                    if (reachedWatchedPoint(el.currentTime, el.duration)) void save(item.part)
                  }}
                  onEnded={() => void save(item.part)}
                />
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
