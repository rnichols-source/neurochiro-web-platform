"use client"

import { useState } from 'react'
import { saveMonthlyEmailDraft, sendMonthlyEmailTest, sendMonthlyEmailToMembers } from '../actions'

export default function EmailAdminClient({
  partners,
  drafts,
}: {
  partners: { id: string; name: string }[]
  drafts: { id: string; subject: string; status: string; scheduledFor: string | null }[]
}) {
  const [note, setNote] = useState<string | null>(null)
  const [draftId, setDraftId] = useState(drafts[0]?.id || '')

  return (
    <div className="space-y-4">
      {note ? <p className="text-sm">{note}</p> : null}
      <form className="grid gap-3 rounded-2xl bg-white p-5" onSubmit={async (event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const result = await saveMonthlyEmailDraft({
          id: draftId || undefined,
          subject: String(form.get('subject') || ''),
          previewText: String(form.get('preview') || ''),
          partnerVendorId: String(form.get('partner') || ''),
          partnerHeadline: String(form.get('headline') || ''),
          partnerBody: String(form.get('body') || ''),
          communityNews: String(form.get('news') || ''),
          spotlight: String(form.get('spotlight') || ''),
          seminarsNote: String(form.get('seminars') || ''),
          scheduledFor: String(form.get('scheduled') || ''),
        })
        if ('error' in result) setNote(result.error)
        else {
          setDraftId(result.id)
          setNote('Draft saved. Member sends stay locked.')
        }
      }}>
        <input name="subject" required defaultValue="This month at NeuroChiro" className="min-h-11 rounded-xl border px-3 text-sm" />
        <input name="preview" placeholder="Preview text" className="min-h-11 rounded-xl border px-3 text-sm" />
        <select name="partner" className="min-h-11 rounded-xl border px-3 text-sm">
          <option value="">No partner feature yet</option>
          {partners.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
        </select>
        <input name="headline" placeholder="Partner headline" className="min-h-11 rounded-xl border px-3 text-sm" />
        <textarea name="body" rows={3} placeholder="Partner feature" className="rounded-xl border p-3 text-sm" />
        <textarea name="news" rows={3} placeholder="Community news" className="rounded-xl border p-3 text-sm" />
        <textarea name="spotlight" rows={3} placeholder="Member spotlight" className="rounded-xl border p-3 text-sm" />
        <textarea name="seminars" rows={2} placeholder="Seminars" className="rounded-xl border p-3 text-sm" />
        <label className="text-sm">
          Hold a send date. This does not send.
          <input name="scheduled" type="datetime-local" className="mt-1 min-h-11 w-full rounded-xl border px-3 text-sm" />
        </label>
        <button type="submit" className="min-h-11 rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white">Save draft</button>
      </form>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="min-h-11 rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white" onClick={async () => {
          if (!draftId) {
            setNote('Save a draft first.')
            return
          }
          const result = await sendMonthlyEmailTest(draftId)
          setNote('error' in result ? result.error : 'Test sent to drray@neurochirodirectory.com.')
        }}>Send test to Dr. Ray</button>
        <button type="button" className="min-h-11 rounded-xl bg-gray-200 px-4 text-sm font-bold" onClick={async () => {
          const result = await sendMonthlyEmailToMembers()
          setNote(result.error)
        }}>Send to members</button>
      </div>

      {drafts.length ? (
        <ul className="space-y-2 text-sm">
          {drafts.map((draft) => (
            <li key={draft.id} className="rounded-xl bg-white p-3">
              <button type="button" className="font-bold" onClick={() => setDraftId(draft.id)}>{draft.subject}</button>
              <p>{draft.status}{draft.scheduledFor ? ` · held for ${new Date(draft.scheduledFor).toLocaleString()}` : ''}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
