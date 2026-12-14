'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Tv, X } from 'lucide-react'
import { track } from '@vercel/analytics'
import { saveToolData } from '@/app/actions/tool-data'
import {
  TV_PORTAL_PROMO_TOOL,
  tvPromoModalAllowed,
  withBannerDismissed,
  withModalSeen,
  type TvPromoRecord,
  type TvPromoView,
} from '@/lib/tv/portal-promo'

type Persist = (record: TvPromoRecord) => Promise<boolean>

async function defaultPersist(record: TvPromoRecord): Promise<boolean> {
  try {
    const saved = await saveToolData(TV_PORTAL_PROMO_TOOL, record)
    return saved.success === true
  } catch {
    return false
  }
}

function trackPromo(event: 'tv_portal_promo_click' | 'tv_portal_promo_dismiss', surface: 'banner' | 'modal') {
  try {
    track(event, { surface })
  } catch {
    // Web Analytics can be off. The page still works.
  }
}

function focusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')]
}

function useIsClient(): boolean {
  const [isClient, setIsClient] = useState(false)
  useEffect(() => {
    // The pop-up is portaled to document.body, which the server render does not have.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true)
  }, [])
  return isClient
}

/**
 * Slim banner plus a one-time pop-up. The server decides who sees it.
 * persist is the tool-data save. A screenshot harness can pass its own.
 * The pop-up does not animate, so reduced motion stays quiet.
 */
export function TvPromo({ copy, href, showBanner, showModal, blockModal, record, persist = defaultPersist }: TvPromoView & { persist?: Persist }) {
  const titleId = useId()
  const pathname = usePathname() || ''
  const dialogRef = useRef<HTMLDivElement>(null)
  const recordRef = useRef<TvPromoRecord | null>(record)
  const persistRef = useRef(persist)
  const chain = useRef(Promise.resolve())
  const ticket = useRef(0)
  const savedOpen = useRef(false)
  const isClient = useIsClient()
  const [bannerOn, setBannerOn] = useState(showBanner)
  const allowed = showModal && !blockModal && tvPromoModalAllowed(pathname, false)
  const [open, setOpen] = useState(allowed)
  const [shown, setShown] = useState(allowed)
  const [prevAllowed, setPrevAllowed] = useState(allowed)

  if (allowed !== prevAllowed) {
    setPrevAllowed(allowed)
    if (!allowed) setOpen(false)
    else if (!shown) {
      setShown(true)
      setOpen(true)
    }
  }

  useEffect(() => {
    persistRef.current = persist
  }, [persist])

  const closeModal = useCallback((tracked: boolean) => {
    setOpen(false)
    if (tracked) trackPromo('tv_portal_promo_dismiss', 'modal')
  }, [])

  const remember = useCallback((next: TvPromoRecord) => {
    recordRef.current = next
    const mine = ++ticket.current
    chain.current = chain.current
      .catch(() => undefined)
      .then(async () => {
        let ok = false
        try {
          ok = await persistRef.current(recordRef.current || next)
        } catch {
          ok = false
        }
        if (mine !== ticket.current) return
        if (!ok) {
          setBannerOn(false)
          setOpen(false)
        }
      })
  }, [])

  useEffect(() => {
    if (!open || savedOpen.current) return
    savedOpen.current = true
    remember(withModalSeen(recordRef.current, new Date()))
  }, [open, remember])

  useLayoutEffect(() => {
    if (!open || !isClient) return
    const node = dialogRef.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    node?.focus()
    const main = document.querySelector('.doctor-portal main')
    const prevBody = document.body.style.overflow
    const prevMain = main instanceof HTMLElement ? main.style.overflow : ''
    document.body.style.overflow = 'hidden'
    if (main instanceof HTMLElement) main.style.overflow = 'hidden'

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeModal(true)
        return
      }
      if (event.key !== 'Tab' || !node) return
      const items = focusable(node)
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const index = items.indexOf(document.activeElement as HTMLElement)
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault()
          items[items.length - 1].focus()
        }
        return
      }
      if (index === -1 || index === items.length - 1) {
        event.preventDefault()
        items[0].focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevBody
      if (main instanceof HTMLElement) main.style.overflow = prevMain
      if (previous && previous.isConnected) previous.focus()
    }
  }, [open, isClient, closeModal])

  function dismissBanner() {
    setBannerOn(false)
    trackPromo('tv_portal_promo_dismiss', 'banner')
    remember(withBannerDismissed(recordRef.current, new Date()))
  }

  const dialog = open ? (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#15202B]/45 p-4"
      style={{
        paddingTop: 'max(1rem, var(--nc-sat))',
        paddingRight: 'max(1rem, var(--nc-sar))',
        paddingBottom: 'max(1rem, var(--nc-sab))',
        paddingLeft: 'max(1rem, var(--nc-sal))',
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal(true)
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-[#F0D3C2] bg-white px-5 py-5 shadow-xl outline-none"
        style={{ fontFamily: 'var(--font-lato), Lato, sans-serif' }}
      >
        <div className="mb-3 flex items-center gap-2 text-[#D66829]">
          <Tv className="h-6 w-6" aria-hidden="true" />
          <p className="text-[14px] font-extrabold" style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}>NeuroChiro TV</p>
        </div>
        <h2 id={titleId} className="text-[22px] font-bold leading-snug text-[#1E2D3B]" style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}>
          {copy.modalTitle}
        </h2>
        <ul className="mt-4 space-y-3">
          {copy.bullets.map((bullet) => (
            <li key={bullet} className="flex gap-3 text-[14px] leading-snug text-[#15202B]">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#D66829]" aria-hidden="true" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[14px] leading-snug text-[#3d4a57]">{copy.priceLine}</p>
        <p className="mt-2 text-[14px] font-bold leading-snug text-[#15202B]">{copy.launchLine}</p>
        <div className="mt-5 flex flex-col gap-2">
          <Link
            href={href}
            onClick={() => trackPromo('tv_portal_promo_click', 'modal')}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#D66829] px-4 text-center text-[15px] font-extrabold text-white"
            style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}
          >
            {copy.modalCta}
          </Link>
          <button
            type="button"
            onClick={() => closeModal(true)}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-[15px] font-bold text-[#15202B]"
            style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}
          >
            {copy.modalLater}
          </button>
        </div>
      </div>
    </div>
  ) : null

  return (
    <>
      {bannerOn ? (
        <div role="region" aria-label={copy.regionLabel} className="mx-4 mt-4 rounded-2xl border border-[#F0D3C2] bg-[#FCEBDF] px-3 py-2 lg:mx-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex min-w-0 flex-1 basis-full items-start gap-2 sm:basis-auto">
              <Tv className="mt-0.5 h-5 w-5 shrink-0 text-[#D66829]" aria-hidden="true" />
              <p className="text-[14px] font-bold leading-snug text-[#15202B]">{copy.banner}</p>
            </div>
            <Link
              href={href}
              onClick={() => trackPromo('tv_portal_promo_click', 'banner')}
              className="inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-3 text-[14px] font-extrabold text-white"
            >
              {copy.bannerCta}
            </Link>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label={copy.dismissLabel}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#15202B]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
      {dialog && isClient ? createPortal(dialog, document.body) : null}
    </>
  )
}
