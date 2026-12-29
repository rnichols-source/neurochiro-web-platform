"use client"

import { useState } from 'react'
import { submitVendorInfoRequest } from '@/app/(public)/marketplace/[slug]/info-request-actions'

export default function InterestForm({
  vendorName,
  vendorSlug,
  defaultName,
  defaultEmail,
  defaultClinic,
  preview,
}: {
  vendorName: string
  vendorSlug: string
  defaultName?: string
  defaultEmail?: string
  defaultClinic?: string
  preview?: boolean
}) {
  const [done, setDone] = useState<null | { shared: boolean }>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (preview) {
      setDone({ shared: new FormData(event.currentTarget).get('share') === 'on' })
      return
    }
    setLoading(true)
    const form = new FormData(event.currentTarget)
    try {
      const result = await submitVendorInfoRequest(vendorSlug, {
        name: String(form.get('name') || ''),
        email: String(form.get('email') || ''),
        clinic: String(form.get('clinic') || ''),
        message: String(form.get('message') || ''),
        shareContact: form.get('share') === 'on',
      })
      if ('error' in result) setError(result.error)
      else setDone({ shared: result.shared })
    } catch {
      setError('We could not send your request. Please try again.')
    }
    setLoading(false)
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-5" role="status">
        <p className="font-bold text-green-800">Request sent</p>
        <p className="mt-1 text-sm text-green-800">
          {done.shared
            ? `${vendorName} has your name, practice, and email, and will follow up.`
            : `Your details stay private. NeuroChiro will follow up with you about ${vendorName}.`}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-[#ECE8E1] bg-white p-5">
      <h2 className="text-lg font-bold text-[#1E2D3B]">I am interested</h2>
      <p className="text-sm text-gray-600">
        Tell {vendorName} you want to hear more. Your contact details go to them only if you tick the share box. Dr. Ray also gets a notice so he can make the introduction.
      </p>
      <input name="name" required maxLength={120} defaultValue={defaultName} placeholder="Your name" className="min-h-11 w-full rounded-xl border bg-gray-50 px-3 text-sm" />
      <input name="email" type="email" required maxLength={200} defaultValue={defaultEmail} placeholder="Email" className="min-h-11 w-full rounded-xl border bg-gray-50 px-3 text-sm" />
      <input name="clinic" maxLength={160} defaultValue={defaultClinic} placeholder="Practice name" className="min-h-11 w-full rounded-xl border bg-gray-50 px-3 text-sm" />
      <textarea name="message" rows={3} maxLength={2000} placeholder="What would you like to know?" className="w-full rounded-xl border bg-gray-50 p-3 text-sm" />
      <label className="flex items-start gap-2 text-sm text-gray-600">
        <input type="checkbox" name="share" className="mt-1 h-4 w-4 accent-[#D66829]" />
        <span>Share my name, practice, and email with {vendorName} so they can follow up</span>
      </label>
      {error ? <p className="text-sm font-bold text-red-600" role="alert">{error}</p> : null}
      <button type="submit" disabled={loading} className="min-h-11 w-full rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white disabled:opacity-50">
        {loading ? 'Sending...' : 'I am interested'}
      </button>
    </form>
  )
}
