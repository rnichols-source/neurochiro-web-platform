'use server'

import { clampScreens } from '@/lib/tv/plans'
import { sendIntakeEmails } from '@/lib/tv/emails'
import { saveIntake, tvById, tvByToken, uploadLogo } from '@/lib/tv/store'

export type IntakeResult = { ok: true } | { ok: false; error: string }

function text(form: FormData, name: string, max = 500): string {
  const value = form.get(name)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function notesWithScreens(notes: string, officeScreens: number, planScreens: number): string | null {
  const clean = notes.replace(/\n?Office says \d+ TV\(s\); plan covers \d+\./g, '').trim()
  const flag = officeScreens !== planScreens ? `Office says ${officeScreens} TV(s); plan covers ${planScreens}.` : ''
  return [clean, flag].filter(Boolean).join('\n') || null
}

export async function submitTvIntake(token: string, form: FormData): Promise<IntakeResult> {
  const row = await tvByToken(token)
  if (!row) return { ok: false, error: 'This setup link is not valid. Use the link in your welcome email.' }

  const practiceName = text(form, 'practiceName', 200)
  const contactName = text(form, 'contactName', 200)
  const contactPhone = text(form, 'contactPhone', 40)
  const shippingName = text(form, 'shippingName', 200)
  const line1 = text(form, 'line1', 200)
  const city = text(form, 'city', 120)
  const state = text(form, 'state', 60)
  const postal = text(form, 'postal_code', 20)
  if (!practiceName || !contactName || !contactPhone) return { ok: false, error: 'Practice name, contact name and phone are required.' }
  if (!shippingName || !line1 || !city || !state || !postal) return { ok: false, error: 'Please complete the shipping address.' }

  let logoPath: string | null = null
  const logo = form.get('logo')
  if (logo instanceof File && logo.size > 0) {
    const uploaded = await uploadLogo(row.id, logo)
    if ('error' in uploaded) return { ok: false, error: uploaded.error }
    logoPath = uploaded.path
  }
  if (row.tier === 'custom' && !logoPath && !row.logoPath && form.get('logoLater') !== 'on') {
    return { ok: false, error: 'Upload your logo, or tick "I will email my logo later".' }
  }

  const website = text(form, 'website', 200)
  const ok = await saveIntake(row.id, {
    practiceName,
    contactName,
    contactPhone,
    website: website || null,
    // Screens are billed in Stripe; the form records how many TVs the office actually has for setup.
    screens: clampScreens(form.get('screens')),
    brandColors: row.tier === 'custom' ? text(form, 'brandColors', 200) || null : null,
    services: row.tier === 'custom' ? text(form, 'services', 2000) || null : null,
    offer: row.tier === 'custom' ? text(form, 'offer', 1000) || null : null,
    logoPath,
    shippingName,
    shippingAddress: { line1, line2: text(form, 'line2', 200) || null, city, state, postal_code: postal, country: 'US' },
    notes: notesWithScreens(text(form, 'notes', 2000), clampScreens(form.get('screens')), row.screens),
  })
  if (!ok) return { ok: false, error: 'We could not save that. Try again, or email support@neurochirodirectory.com.' }
  const fresh = await tvById(row.id)
  if (fresh) await sendIntakeEmails(fresh)
  return { ok: true }
}
