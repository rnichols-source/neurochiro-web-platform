'use client'

import { useState } from 'react'
import { CHANNEL_LABELS, REFERRAL_CHANNELS, REFERRAL_STATUSES, STATUS_LABELS } from '@/lib/doctor-reported/referrals'
import { saveDoctorReportedReferral } from '@/app/(doctor)/doctor/reported-referral-actions'

export function ReportedReferralForm() {
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function onSubmit(formData: FormData) {
    setSaving(true)
    setMessage('')
    const result = await saveDoctorReportedReferral({
      patientLabel: String(formData.get('patientLabel') || ''),
      channel: String(formData.get('channel') || ''),
      status: String(formData.get('status') || ''),
      note: String(formData.get('note') || ''),
    })
    setSaving(false)
    setMessage(result.ok ? 'Saved. Thank you for telling us.' : result.error)
  }

  return (
    <section id="report-referral" className="rounded-[26px] border border-[#F3D2BE] bg-white p-5">
      <p className="text-[12px] font-extrabold tracking-[0.1em] text-[#D66829]" style={{ textTransform: 'uppercase' }}>NeuroChiro patients</p>
      <h2 className="mt-2 text-[20px] font-extrabold text-[#15202B]">Did a patient find you through NeuroChiro? Tell us</h2>
      <p className="mt-1 text-[14px] text-[#5b6773]">Use this when they contacted your office directly, by Instagram, your website, phone, or walking in. These do not come through the NeuroChiro request form.</p>
      <form action={onSubmit} className="mt-4 grid gap-3">
        <label className="text-sm">First name or initial, optional
          <input name="patientLabel" className="mt-1 block min-h-11 w-full rounded-xl border border-black/10 px-3" />
        </label>
        <label className="text-sm">How they reached you
          <select name="channel" required className="mt-1 block min-h-11 w-full rounded-xl border border-black/10 px-3">
            {REFERRAL_CHANNELS.map((channel) => <option key={channel} value={channel}>{CHANNEL_LABELS[channel]}</option>)}
          </select>
        </label>
        <label className="text-sm">Where it stands
          <select name="status" required className="mt-1 block min-h-11 w-full rounded-xl border border-black/10 px-3">
            {REFERRAL_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
          </select>
        </label>
        <label className="text-sm">Note, optional
          <textarea name="note" rows={3} className="mt-1 block w-full rounded-xl border border-black/10 px-3 py-2" />
        </label>
        <button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-[#D66829] px-4 font-bold text-white">{saving ? 'Saving...' : 'Tell us'}</button>
        {message ? <p className="text-sm text-[#15202B]">{message}</p> : null}
      </form>
    </section>
  )
}
