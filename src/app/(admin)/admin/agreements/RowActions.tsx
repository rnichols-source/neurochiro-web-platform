'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { copyAgreementLink, replaceAgreementLink, resendAgreementLink, type LinkActionResult } from './actions'

const button = 'min-h-9 rounded-lg border border-white/10 px-3 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function RowActions({
  doctorId,
  email,
  signed,
  hasLink,
}: {
  doctorId: string
  email: string
  signed: boolean
  hasLink: boolean
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [note, setNote] = useState('')

  function run(action: (id: string) => Promise<LinkActionResult>, after?: (result: Extract<LinkActionResult, { ok: true }>) => Promise<string>) {
    setNote('')
    start(async () => {
      const result = await action(doctorId)
      if (!result.ok) {
        setNote(result.error)
        return
      }
      setNote(after ? await after(result) : result.message || 'Done.')
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={button}
          disabled={pending}
          onClick={() => run(copyAgreementLink, async (result) => ((await copyText(result.url)) ? 'Link copied.' : result.url))}
        >
          Copy link
        </button>
        {signed ? null : (
          <button
            type="button"
            className={button}
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Email the signing link to ${email}?`)) run(resendAgreementLink)
            }}
          >
            Resend link
          </button>
        )}
        {signed || !hasLink ? null : (
          <button
            type="button"
            className={button}
            disabled={pending}
            onClick={() => {
              if (window.confirm('Make a new link? The old link will stop working.')) {
                run(replaceAgreementLink, async (result) => ((await copyText(result.url)) ? 'New link copied. The old one no longer works.' : result.url))
              }
            }}
          >
            New link
          </button>
        )}
      </div>
      {note ? <p role="status" className="max-w-xs break-all text-xs text-gray-300">{note}</p> : null}
    </div>
  )
}
