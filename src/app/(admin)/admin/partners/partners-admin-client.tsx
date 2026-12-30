"use client"

import { useState } from 'react'
import { addPartner, saveDeliverable, schedulePartnerEvent, setPartnerPerk, setPartnerPlan } from './actions'

export default function PartnersAdminClient({
  partners,
}: {
  partners: { id: string; name: string; slug: string | null; active: boolean; planLabel: string }[]
}) {
  const [note, setNote] = useState<string | null>(null)
  const firstId = partners[0]?.id || ''

  return (
    <div className="space-y-6">
      {note ? <p className="text-sm">{note}</p> : null}

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Add a partner</h2>
        <form className="mt-3 grid gap-3" onSubmit={async (event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const result = await addPartner({
            name: String(form.get('name') || ''),
            website: String(form.get('website') || ''),
            contactEmail: String(form.get('email') || ''),
            shortDescription: String(form.get('about') || ''),
            perkTitle: String(form.get('perk') || ''),
            perkCode: String(form.get('code') || ''),
            plan: String(form.get('plan') || 'monthly'),
          })
          setNote('error' in result ? result.error : `Added ${result.slug}.`)
        }}>
          <input name="name" required placeholder="Partner name" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="website" placeholder="https://" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="email" type="email" placeholder="Partner email" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="about" placeholder="Short description" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="perk" placeholder="Member deal" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="code" placeholder="Member code" className="min-h-11 rounded-xl border px-3 text-sm" />
          <select name="plan" className="min-h-11 rounded-xl border px-3 text-sm">
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
          <button type="submit" className="min-h-11 rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white">Add partner</button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-black">Current partners</h2>
        {partners.length === 0 ? <p className="text-sm text-gray-500">No partner records yet.</p> : partners.map((partner) => (
          <article key={partner.id} className="rounded-2xl bg-white p-4 text-sm">
            <p className="font-bold">{partner.name}</p>
            <p>{partner.planLabel} · {partner.active ? 'live' : 'hidden'}{partner.slug ? ` · ${partner.slug}` : ''}</p>
            <form className="mt-3 grid gap-2 md:grid-cols-3" onSubmit={async (event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const result = await setPartnerPerk({
                vendorId: partner.id,
                title: String(form.get('perk') || ''),
                code: String(form.get('code') || ''),
              })
              setNote('error' in result ? result.error : 'Perk saved.')
            }}>
              <input name="perk" placeholder="Member deal" className="min-h-11 rounded-xl border px-3" />
              <input name="code" placeholder="Code" className="min-h-11 rounded-xl border px-3" />
              <button type="submit" className="min-h-11 rounded-xl bg-[#1E2D3B] px-3 font-bold text-white">Save deal</button>
            </form>
            <form className="mt-2 flex flex-wrap gap-2" onSubmit={async (event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const result = await setPartnerPlan({
                vendorId: partner.id,
                plan: String(form.get('plan') || 'monthly'),
                status: String(form.get('status') || 'trial'),
                active: form.get('active') === 'on',
              })
              setNote('error' in result ? result.error : 'Plan saved.')
            }}>
              <select name="plan" className="min-h-11 rounded-xl border px-3">
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
              <select name="status" className="min-h-11 rounded-xl border px-3">
                <option value="trial">6-month minimum</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="ended">Ended</option>
              </select>
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" name="active" defaultChecked={partner.active} />
                Live on the doctor portal
              </label>
              <button type="submit" className="min-h-11 rounded-xl bg-gray-100 px-3 font-bold">Save plan</button>
            </form>
          </article>
        ))}
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Schedule an event</h2>
        <form className="mt-3 grid gap-3" onSubmit={async (event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const result = await schedulePartnerEvent({
            vendorId: String(form.get('vendorId') || ''),
            kind: String(form.get('kind') || 'demo'),
            title: String(form.get('title') || ''),
            description: String(form.get('description') || ''),
            startsAt: String(form.get('startsAt') || ''),
            joinUrl: String(form.get('joinUrl') || ''),
            replayUrl: String(form.get('replayUrl') || ''),
            published: form.get('published') === 'on',
          })
          setNote('error' in result ? result.error : 'Event saved.')
        }}>
          <select name="vendorId" defaultValue={firstId} className="min-h-11 rounded-xl border px-3 text-sm">
            {partners.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
          </select>
          <select name="kind" className="min-h-11 rounded-xl border px-3 text-sm">
            <option value="demo">Live demo</option>
            <option value="lecture">Live lecture</option>
            <option value="weekly_adjustment">Weekly Adjustment</option>
          </select>
          <input name="title" required placeholder="Title" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="startsAt" type="datetime-local" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="joinUrl" placeholder="Join link" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="replayUrl" placeholder="Replay link" className="min-h-11 rounded-xl border px-3 text-sm" />
          <textarea name="description" rows={2} placeholder="Short description" className="rounded-xl border p-3 text-sm" />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="published" defaultChecked />
            Show in the doctor portal
          </label>
          <button type="submit" className="min-h-11 rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white">Save event</button>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="font-heading text-lg font-black">Add a deliverable</h2>
        <form className="mt-3 grid gap-3" onSubmit={async (event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const result = await saveDeliverable({
            vendorId: String(form.get('vendorId') || ''),
            kind: String(form.get('kind') || 'email_feature'),
            periodLabel: String(form.get('period') || ''),
            scheduledFor: String(form.get('date') || ''),
          })
          setNote('error' in result ? result.error : 'Deliverable saved.')
        }}>
          <select name="vendorId" defaultValue={firstId} className="min-h-11 rounded-xl border px-3 text-sm">
            {partners.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
          </select>
          <select name="kind" className="min-h-11 rounded-xl border px-3 text-sm">
            <option value="email_feature">Monthly email feature</option>
            <option value="social_post">Social post or story</option>
            <option value="weekly_adjustment">Weekly Adjustment guest spot</option>
            <option value="demo">Live Zoom demo</option>
            <option value="report">Quarterly results report</option>
            <option value="lecture">Live lecture or co-branded training</option>
          </select>
          <input name="period" required placeholder="January 2027 or Q1 2027" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="date" type="date" className="min-h-11 rounded-xl border px-3 text-sm" />
          <button type="submit" className="min-h-11 rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white">Save deliverable</button>
        </form>
      </section>
    </div>
  )
}
