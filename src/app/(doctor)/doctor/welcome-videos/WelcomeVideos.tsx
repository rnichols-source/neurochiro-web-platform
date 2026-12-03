'use client'

import { useEffect, useRef, useState } from 'react'
import { markVideoWatched } from './actions'
import { reachedWatchedPoint, vimeoMethodReply, vimeoProgressFromMessage } from '@/lib/onboarding-videos/logic'

type Part = { part: number; title: string; url: string | null }

type VimeoTime = { seconds: number; duration: number; percent: number }

type VimeoPlayerInstance = {
  on(event: 'timeupdate' | 'ended', cb: (data: VimeoTime) => void): void
  off(event: 'timeupdate' | 'ended'): void
  getDuration(): Promise<number>
  getCurrentTime(): Promise<number>
}

type VimeoPlayerCtor = new (el: HTMLIFrameElement) => VimeoPlayerInstance

declare global {
  interface Window {
    Vimeo?: { Player: VimeoPlayerCtor }
  }
}

let playerScript: Promise<VimeoPlayerCtor> | null = null

function loadVimeoPlayer(): Promise<VimeoPlayerCtor> {
  if (typeof window !== 'undefined' && window.Vimeo?.Player) return Promise.resolve(window.Vimeo.Player)
  if (playerScript) return playerScript
  playerScript = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-nc-vimeo-player]')
    if (existing) {
      if (window.Vimeo?.Player) {
        resolve(window.Vimeo.Player)
        return
      }
      existing.addEventListener('load', () => {
        if (window.Vimeo?.Player) resolve(window.Vimeo.Player)
        else reject(new Error('Vimeo player failed to load'))
      }, { once: true })
      existing.addEventListener('error', () => reject(new Error('Vimeo player failed to load')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://player.vimeo.com/api/player.js'
    script.async = true
    script.dataset.ncVimeoPlayer = '1'
    script.onload = () => {
      if (window.Vimeo?.Player) resolve(window.Vimeo.Player)
      else reject(new Error('Vimeo player failed to load'))
    }
    script.onerror = () => reject(new Error('Vimeo player failed to load'))
    document.head.appendChild(script)
  })
  return playerScript
}

function VimeoEmbed({ part, src, onWatched }: { part: number; src: string; onWatched: (part: number) => void }) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const marked = useRef(false)
  const onWatchedRef = useRef(onWatched)
  onWatchedRef.current = onWatched

  useEffect(() => {
    let player: VimeoPlayerInstance | null = null
    let cancelled = false
    marked.current = false

    function maybeSave(seconds: number, duration: number) {
      if (marked.current || cancelled) return
      if (!reachedWatchedPoint(seconds, duration)) return
      marked.current = true
      onWatchedRef.current(part)
    }

    function markEnded() {
      if (marked.current || cancelled) return
      marked.current = true
      onWatchedRef.current(part)
    }

    let lastSeconds: number | null = null
    let lastDuration: number | null = null
    function considerTimes() {
      if (lastSeconds == null || lastDuration == null) return
      maybeSave(lastSeconds, lastDuration)
    }

    function askTime() {
      const frame = iframeRef.current?.contentWindow
      if (!frame) return
      frame.postMessage(JSON.stringify({ method: 'getCurrentTime' }), '*')
      frame.postMessage(JSON.stringify({ method: 'getDuration' }), '*')
    }

    function onMessage(event: MessageEvent) {
      if (cancelled) return
      if (event.origin !== 'https://player.vimeo.com' && event.origin !== 'https://vimeo.com') return
      if (iframeRef.current?.contentWindow && event.source && event.source !== iframeRef.current.contentWindow) return
      const progress = vimeoProgressFromMessage(event.data)
      if (progress) {
        if (progress.event === 'ended') markEnded()
        else maybeSave(progress.seconds, progress.duration)
      }
      const reply = vimeoMethodReply(event.data)
      if (reply?.method === 'getCurrentTime') {
        lastSeconds = reply.value
        considerTimes()
      }
      if (reply?.method === 'getDuration') {
        lastDuration = reply.value
        considerTimes()
      }
    }
    window.addEventListener('message', onMessage)
    const poll = window.setInterval(askTime, 1000)
    askTime()

    void loadVimeoPlayer().then((Player) => {
      if (cancelled || !iframeRef.current) return
      player = new Player(iframeRef.current)
      player.on('timeupdate', (data) => maybeSave(data.seconds, data.duration))
      player.on('ended', () => markEnded())
      void player.getDuration().then(async (duration) => {
        const seconds = await player?.getCurrentTime()
        if (typeof seconds === 'number') maybeSave(seconds, duration)
      }).catch(() => undefined)
    }).catch(() => undefined)

    return () => {
      cancelled = true
      window.clearInterval(poll)
      window.removeEventListener('message', onMessage)
      player?.off('timeupdate')
      player?.off('ended')
    }
  }, [part, src])

  const embed = src.includes('?') ? `${src}&dnt=1` : src
  return (
    <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg bg-black">
      <iframe
        ref={iframeRef}
        src={embed}
        className="h-full w-full"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        title={`Part ${part} onboarding video`}
      />
    </div>
  )
}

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
                <VimeoEmbed part={item.part} src={item.url} onWatched={(part) => { void save(part) }} />
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
