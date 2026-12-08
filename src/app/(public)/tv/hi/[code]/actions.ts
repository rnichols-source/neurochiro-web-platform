'use server'

import { headers } from 'next/headers'
import { createLead } from '@/lib/leads/create-lead'
import { requiredPhoneError } from '@/lib/leads/validate'
import { rateLimit } from '@/lib/rate-limit'
import { isValidCode, QR_UTM_SOURCE } from '@/lib/tv/qr'
import { codeByValue } from '@/lib/tv/qr-store'

export type TvNoteResult = { ok: true } | { ok: false; error: string }

const limiter = rateLimit('tv-note', { maxRequests: 3, windowMs: 60_000 })

function text(form: FormData, key: string, max: number): string {
  const value = form.get(key)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/**
 * A patient's note from a TV scan page. It goes through the normal lead pipeline to the doctor, tagged
 * utm_source=neurochiro_tv, utm_campaign=<slide>, utm_content=<office code>, so it shows up in the monthly report.
 */
export async function sendTvNote(code: string, form: FormData): Promise<TvNoteResult> {
  if (!isValidCode(code)) return { ok: false, error: 'This link is not active.' }
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (!limiter.check(ip).allowed) return { ok: false, error: 'Too many tries. Wait a minute and try again.' }

  const row = await codeByValue(code)
  if (!row || !row.active || !row.doctorId) return { ok: false, error: 'This link is not active.' }

  const name = text(form, 'name', 120)
  const phone = text(form, 'phone', 40)
  const email = text(form, 'email', 200)
  const note = text(form, 'note', 600)
  if (!name) return { ok: false, error: 'Please add your name.' }
  const phoneError = requiredPhoneError(phone)
  if (phoneError) return { ok: false, error: phoneError }
  if (form.get('consent') !== 'on') return { ok: false, error: 'Please tick the box so the office can contact you.' }

  const result = await createLead({
    doctorId: row.doctorId,
    name,
    phone,
    email: email || null,
    message: note || null,
    consentText: String(form.get('consentText') || '').slice(0, 400) || 'I am asking this office to contact me about becoming a patient.',
    source: 'tv_qr',
    ip,
    utmSource: QR_UTM_SOURCE,
    utmCampaign: row.slideKey,
    utmContent: row.officeCode,
    honeypot: text(form, '_hp', 200),
    startedAt: text(form, 'startedAt', 20) || null,
  })
  if (!result.ok) return { ok: false, error: result.error || 'Something went wrong. Please try again.' }
  return { ok: true }
}
