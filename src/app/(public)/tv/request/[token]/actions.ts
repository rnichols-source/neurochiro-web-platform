'use server'

import { sendRequestEmails } from '@/lib/tv/emails'
import { countActivePromos, countRequestsForCycle, insertRequest, uploadRequestPhoto } from '@/lib/tv/request-store'
import { isIncluded, planRequest, TV_MAX_ACTIVE_PROMOS } from '@/lib/tv/requests'
import { tvByToken } from '@/lib/tv/store'

export type RequestResult = { ok: true; goLiveDate: string; included: boolean } | { ok: false; error: string }

function text(form: FormData, name: string, max = 500): string {
  const value = form.get(name)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export async function submitTvRequest(token: string, form: FormData): Promise<RequestResult> {
  const row = await tvByToken(token)
  if (!row) return { ok: false, error: 'This link is not valid. Use the link in your NeuroChiro TV emails.' }
  if (row.status === 'canceled') return { ok: false, error: 'This NeuroChiro TV plan is canceled. Reply to any NeuroChiro TV email to restart it.' }

  const input = {
    kind: text(form, 'kind', 20),
    title: text(form, 'title', 80),
    whenText: text(form, 'whenText', 120) || null,
    whereText: text(form, 'whereText', 120) || null,
    details: text(form, 'details', 400) || null,
    cta: text(form, 'cta', 120) || null,
    startDate: text(form, 'startDate', 10) || null,
    endDate: text(form, 'endDate', 10) || null,
  }
  const planned = planRequest(input, new Date())
  if (!planned.ok) return planned
  const { plan } = planned

  if (plan.kind === 'promo') {
    const active = await countActivePromos(row.id, new Date().toISOString().slice(0, 10))
    if (active >= TV_MAX_ACTIVE_PROMOS) {
      return { ok: false, error: `You already have ${TV_MAX_ACTIVE_PROMOS} promos scheduled. Reply to any NeuroChiro TV email to swap one out.` }
    }
  }

  let photoPath: string | null = null
  const photo = form.get('photo')
  if (photo instanceof File && photo.size > 0) {
    const uploaded = await uploadRequestPhoto(row.id, photo)
    if ('error' in uploaded) return { ok: false, error: uploaded.error }
    photoPath = uploaded.path
  }

  const already = await countRequestsForCycle(row.id, plan.cycleMonth)
  const included = isIncluded(row.tier, already)
  const saved = await insertRequest({
    tvSubscriptionId: row.id,
    plan,
    title: input.title,
    whenText: input.whenText,
    whereText: input.whereText,
    details: input.details,
    cta: input.cta,
    photoPath,
    included,
  })
  if (!saved) return { ok: false, error: 'We could not save that. Try again, or reply to any NeuroChiro TV email.' }
  await sendRequestEmails(row, saved)
  return { ok: true, goLiveDate: saved.goLiveDate, included }
}
