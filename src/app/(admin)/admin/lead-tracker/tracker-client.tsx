'use client'

import { useMemo, useState } from 'react'
import { doctorsCsv, type DoctorLeadRow } from '@/lib/lead-tracker/compute'
import { lookupLeadDemand, saveAdminReportedReferral } from './actions'
import type { ReportedReferral } from '@/lib/lead-tracker/compute'
import { CHANNEL_LABELS, REFERRAL_CHANNELS, REFERRAL_STATUSES, STATUS_LABELS } from '@/lib/doctor-reported/referrals'

type LookupResult = {
  label: string
  within15: { total: number; unmatched: number; waitlist: number; mentions: number }
  within30: { total: number; unmatched: number; waitlist: number; mentions: number }
  doctorsWithin30: number
  recruitingLine: string
}

export function LeadTrackerClient({ rows, reported }: { rows: DoctorLeadRow[]; reported: ReportedReferral[] }) {
  const [adminMessage, setAdminMessage] = useState('')
  const [state, setState] = useState('')
  const [city, setCity] = useState('')
  const [tier, setTier] = useState('')
  const [sort, setSort] = useState<keyof DoctorLeadRow>('allTime')
  const [query, setQuery] = useState('')
  const [lookup, setLookup] = useState<LookupResult | null>(null)
  const [lookupError, setLookupError] = useState('')
  const [looking, setLooking] = useState(false)

  const states = useMemo(() => [...new Set(rows.map((row) => row.state).filter(Boolean))].sort(), [rows])
  const tiers = useMemo(() => [...new Set(rows.map((row) => row.tier).filter(Boolean))].sort(), [rows])

  const visible = useMemo(() => {
    const filtered = rows.filter((row) => {
      if (state && row.state !== state) return false
      if (city && !row.city.toLowerCase().includes(city.trim().toLowerCase())) return false
      if (tier && row.tier !== tier) return false
      return true
    })
    return [...filtered].sort((a, b) => {
      const left = a[sort]
      const right = b[sort]
      if (typeof left === 'number' && typeof right === 'number') return right - left
      return String(right || '').localeCompare(String(left || ''))
    })
  }, [rows, state, city, tier, sort])

  function exportCsv() {
    const blob = new Blob([doctorsCsv(visible)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'lead-tracker.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function runLookup() {
    setLooking(true)
    setLookupError('')
    const result = await lookupLeadDemand(query)
    setLooking(false)
    if ('error' in result) {
      setLookup(null)
      setLookupError(result.error)
      return
    }
    setLookup(result)
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <h2 className="text-lg font-bold text-neuro-navy">Area lookup</h2>
        <p className="mt-1 text-sm text-neuro-gray">Enter a ZIP code or City, ST. Counts use Instagram waitlist and demand mentions from the last 90 days.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="29650 or Greer, SC" className="min-h-11 rounded-xl border border-black/10 px-3" />
          <button type="button" onClick={runLookup} className="min-h-11 rounded-xl bg-neuro-orange px-4 font-bold text-white">{looking ? 'Looking up...' : 'Look up'}</button>
        </div>
        {lookupError ? <p className="mt-2 text-sm text-red-700">{lookupError}</p> : null}
        {lookup ? (
          <div className="mt-3 text-sm text-neuro-navy">
            <p className="font-bold">{lookup.recruitingLine}</p>
            <p className="mt-1">Within 15 miles: {lookup.within15.total} ({lookup.within15.waitlist} Instagram waitlist, {lookup.within15.mentions} demand mentions, {lookup.within15.unmatched} unmatched).</p>
            <p>Within 30 miles: {lookup.within30.total} ({lookup.within30.waitlist} Instagram waitlist, {lookup.within30.mentions} demand mentions, {lookup.within30.unmatched} unmatched).</p>
            <p>Member doctors within 30 miles: {lookup.doctorsWithin30}.</p>
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm">State
            <select value={state} onChange={(event) => setState(event.target.value)} className="mt-1 block min-h-11 rounded-xl border border-black/10 px-3">
              <option value="">All states</option>
              {states.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="text-sm">City
            <input value={city} onChange={(event) => setCity(event.target.value)} className="mt-1 block min-h-11 rounded-xl border border-black/10 px-3" />
          </label>
          <label className="text-sm">Plan
            <select value={tier} onChange={(event) => setTier(event.target.value)} className="mt-1 block min-h-11 rounded-xl border border-black/10 px-3">
              <option value="">All plans</option>
              {tiers.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="text-sm">Sort
            <select value={sort} onChange={(event) => setSort(event.target.value as keyof DoctorLeadRow)} className="mt-1 block min-h-11 rounded-xl border border-black/10 px-3">
              <option value="allTime">All time</option>
              <option value="thisMonth">This month</option>
              <option value="lastMonth">Last month</option>
              <option value="last90">Last 90 days</option>
              <option value="openStalled">Open or stalled</option>
              <option value="medianResponseHours">Median response</option>
            </select>
          </label>
          <button type="button" onClick={exportCsv} className="min-h-11 rounded-xl border border-black/10 px-4 font-bold">Export CSV</button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase tracking-wide text-neuro-gray">
                <th className="py-2 pr-3">Doctor</th>
                <th className="py-2 pr-3">Area</th>
                <th className="py-2 pr-3">Plan</th>
                <th className="py-2 pr-3">Month</th>
                <th className="py-2 pr-3">Last month</th>
                <th className="py-2 pr-3">90 days</th>
                <th className="py-2 pr-3">Requests</th>
                <th className="py-2 pr-3">Doctor-reported</th>
                <th className="py-2 pr-3">Total from NeuroChiro</th>
                <th className="py-2 pr-3">Delivered</th>
                <th className="py-2 pr-3">Ack</th>
                <th className="py-2 pr-3">Contacted</th>
                <th className="py-2 pr-3">Booked</th>
                <th className="py-2 pr-3">Started care</th>
                <th className="py-2 pr-3">Last lead</th>
                <th className="py-2 pr-3">Median hours</th>
                <th className="py-2 pr-3">Open</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.doctorId} className="border-b border-black/5">
                  <td className="py-2 pr-3 font-medium">{row.name}</td>
                  <td className="py-2 pr-3">{[row.city, row.state].filter(Boolean).join(', ')}</td>
                  <td className="py-2 pr-3">{row.tier}</td>
                  <td className="py-2 pr-3">{row.thisMonth}</td>
                  <td className="py-2 pr-3">{row.lastMonth}</td>
                  <td className="py-2 pr-3">{row.last90}</td>
                  <td className="py-2 pr-3">{row.allTime}</td>
                  <td className="py-2 pr-3">{row.doctorReported}</td>
                  <td className="py-2 pr-3">{row.totalFromNeuroChiro}</td>
                  <td className="py-2 pr-3">{row.delivered}</td>
                  <td className="py-2 pr-3">{row.acknowledged}</td>
                  <td className="py-2 pr-3">{row.contacted}</td>
                  <td className="py-2 pr-3">{row.booked}</td>
                  <td className="py-2 pr-3">{row.startedCare}</td>
                  <td className="py-2 pr-3">{row.lastLeadAt ? row.lastLeadAt.slice(0, 10) : ''}</td>
                  <td className="py-2 pr-3">{row.medianResponseHours ?? ''}</td>
                  <td className="py-2 pr-3">{row.openStalled}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <h2 className="text-lg font-bold text-neuro-navy">Doctor-reported patients</h2>
        <p className="mt-1 text-sm text-neuro-gray">Patients who found a doctor through NeuroChiro and contacted the office directly. These are separate from NeuroChiro request-form leads.</p>
        <form
          className="mt-3 grid gap-2 sm:grid-cols-2"
          action={async (formData) => {
            const result = await saveAdminReportedReferral({
              id: String(formData.get('id') || '') || undefined,
              doctorId: String(formData.get('doctorId') || ''),
              patientLabel: String(formData.get('patientLabel') || ''),
              channel: String(formData.get('channel') || ''),
              status: String(formData.get('status') || ''),
              note: String(formData.get('note') || ''),
            })
            setAdminMessage('error' in result && result.error ? result.error : 'Saved.')
          }}
        >
          <select name="doctorId" required className="min-h-11 rounded-xl border border-black/10 px-3">
            <option value="">Choose doctor</option>
            {rows.map((row) => <option key={row.doctorId} value={row.doctorId}>{row.name}</option>)}
          </select>
          <input name="patientLabel" placeholder="First name or initial, optional" className="min-h-11 rounded-xl border border-black/10 px-3" />
          <select name="channel" className="min-h-11 rounded-xl border border-black/10 px-3">
            {REFERRAL_CHANNELS.map((channel) => <option key={channel} value={channel}>{CHANNEL_LABELS[channel]}</option>)}
          </select>
          <select name="status" className="min-h-11 rounded-xl border border-black/10 px-3">
            {REFERRAL_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
          </select>
          <input name="note" placeholder="Note" className="min-h-11 rounded-xl border border-black/10 px-3 sm:col-span-2" />
          <input type="hidden" name="id" value="" />
          <button type="submit" className="min-h-11 rounded-xl bg-neuro-orange px-4 font-bold text-white">Add report</button>
        </form>
        {adminMessage ? <p className="mt-2 text-sm">{adminMessage}</p> : null}
        <ul className="mt-3 space-y-2 text-sm">
          {reported.map((row) => (
            <li key={row.id} className="rounded-xl border border-black/5 p-3">
              <strong>{row.doctorName}</strong> · {CHANNEL_LABELS[row.channel as keyof typeof CHANNEL_LABELS] || row.channel} · {STATUS_LABELS[row.status as keyof typeof STATUS_LABELS] || row.status} · {row.reported_by} · {row.reported_at.slice(0, 10)}
              {row.note ? <span className="block text-neuro-gray">{row.note}</span> : null}
              <form
                className="mt-2 flex flex-wrap gap-2"
                action={async (formData) => {
                  const result = await saveAdminReportedReferral({
                    id: row.id,
                    doctorId: row.doctor_id,
                    patientLabel: row.patient_label || '',
                    channel: String(formData.get('channel') || row.channel),
                    status: String(formData.get('status') || row.status),
                    note: String(formData.get('note') || row.note || ''),
                    reportedAt: row.reported_at,
                  })
                  setAdminMessage('error' in result && result.error ? result.error : 'Updated.')
                }}
              >
                <select name="status" defaultValue={row.status} className="min-h-11 rounded-xl border border-black/10 px-3">
                  {REFERRAL_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                </select>
                <input type="hidden" name="channel" value={row.channel} />
                <input name="note" defaultValue={row.note || ''} className="min-h-11 rounded-xl border border-black/10 px-3" />
                <button type="submit" className="min-h-11 rounded-xl border border-black/10 px-3 font-bold">Update</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
