'use server'

import { headers } from 'next/headers'
import { Resend } from 'resend'
import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { TRANSACTIONAL_FROM, logResendResult } from '@/lib/email-sender'
import { wrapEmail } from '@/lib/email-template'
import { rateLimit } from '@/lib/rate-limit'
import { asLooseDb, asRow } from '@/lib/synapse/loose-db'
import { cleanInfoRequest, INFO_REQUEST_NOTIFY_TO, noticeEmail, partnerEmail, partnerPortalNotice, type InfoRequestInput } from '@/lib/partners/info-request'

const limiter = rateLimit('vendor-info-request', { maxRequests: 5, windowMs: 10 * 60_000 })
const DASHBOARD_URL = 'https://www.neurochiro.co/vendor/dashboard'

async function sendOne(resend: Resend, label: string, msg: { to: string[]; replyTo?: string; subject: string; html: string }): Promise<boolean> {
  try {
    const result = await resend.emails.send({ from: TRANSACTIONAL_FROM, to: msg.to, replyTo: msg.replyTo, subject: msg.subject, html: wrapEmail(msg.html) })
    return !logResendResult(label, result)
  } catch (error) {
    console.error(label, 'send failed', error instanceof Error ? error.name : 'error')
    return false
  }
}

export async function submitVendorInfoRequest(vendorSlug: string, input: Partial<InfoRequestInput>): Promise<{ ok: true; shared: boolean } | { error: string }> {
  const clean = cleanInfoRequest(input)
  if ('error' in clean) return clean

  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (!limiter.check(`${ip}:${clean.email}`).allowed) return { error: 'Too many requests. Please try again in a few minutes.' }

  const db = asLooseDb(createAdminClient())
  const { data: vendorData } = await db.from('vendors').select('id, name, email, contact_email, is_active').eq('slug', String(vendorSlug || '')).maybeSingle()
  const vendor = asRow<{ id: string; name: string; email: string | null; contact_email: string | null; is_active: boolean | null }>(vendorData)
  if (!vendor || vendor.is_active === false) return { error: 'This partner is not taking requests right now.' }

  let userId: string | null = null
  try {
    const { data: { user } } = await createServerSupabase().auth.getUser()
    userId = user?.id || null
  } catch {
    userId = null
  }

  const { data: inserted, error } = await db.from('vendor_info_requests').insert({
    vendor_id: vendor.id,
    doctor_user_id: userId,
    name: clean.name,
    email: clean.email,
    clinic: clean.clinic || null,
    message: clean.message || null,
    share_contact: clean.shareContact,
  }).select('id').single()
  const row = asRow<{ id: string }>(inserted)
  if (error || !row) {
    console.error('[vendor-info-request] insert failed', error?.code || 'no row')
    return { error: 'We could not send your request. Please try again.' }
  }

  const key = process.env.RESEND_API_KEY
  const partnerTo = (vendor.contact_email || '').trim() || null
  let partnerSent = false
  let noticeSent = false
  if (key) {
    const resend = new Resend(key)
    if (partnerTo) {
      const mail = partnerEmail(vendor.name, clean, DASHBOARD_URL)
      partnerSent = await sendOne(resend, '[vendor-info-request] partner', { to: [partnerTo], replyTo: clean.shareContact ? clean.email : INFO_REQUEST_NOTIFY_TO, ...mail })
    }
    const notice = noticeEmail(vendor.name, clean, partnerTo, partnerSent)
    noticeSent = await sendOne(resend, '[vendor-info-request] notice', { to: [INFO_REQUEST_NOTIFY_TO], replyTo: clean.email, ...notice })
  } else {
    console.error('[vendor-info-request] RESEND_API_KEY missing; request saved without email')
  }

  const portal = partnerPortalNotice(clean)
  const note = await createAdminClient().from('notifications').insert({
    user_id: vendor.id,
    title: portal.title,
    body: portal.body,
    type: 'system',
    priority: 'important',
    link: '/vendor/dashboard',
  })
  if (note.error) console.error('[vendor-info-request] portal notice failed', note.error.code || 'insert')

  const now = new Date().toISOString()
  await db.from('vendor_info_requests').update({
    partner_emailed_at: partnerSent ? now : null,
    notice_emailed_at: noticeSent ? now : null,
  }).eq('id', row.id)

  // The request is saved either way, and the partner sees it in the dashboard.
  return { ok: true, shared: clean.shareContact }
}

export type VendorInfoRequestView = {
  id: string
  shared: boolean
  name: string | null
  email: string | null
  clinic: string | null
  message: string | null
  createdAt: string
}

/** For the signed-in partner: every request. Contact details appear only when the doctor opted in. */
export async function loadVendorInfoRequests(): Promise<{ requests: VendorInfoRequestView[] } | { error: string }> {
  const { data: { user } } = await createServerSupabase().auth.getUser()
  if (!user) return { error: 'Sign in to see requests.' }
  const db = asLooseDb(createAdminClient())
  const { data: vendorData } = await db.from('vendors').select('id').eq('id', user.id).maybeSingle()
  if (!asRow<{ id: string }>(vendorData)) return { error: 'No vendor profile is attached to this account.' }
  const result = await db
    .from('vendor_info_requests')
    .select('id, name, email, clinic, message, share_contact, created_at')
    .eq('vendor_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100)
  if (result.error) return { error: 'Requests are unavailable right now.' }
  const rows = (result.data as { id: string; name: string; email: string; clinic: string | null; message: string | null; share_contact: boolean; created_at: string }[] | null) || []
  return {
    requests: rows.map((r) => r.share_contact
      ? { id: r.id, shared: true, name: r.name, email: r.email, clinic: r.clinic, message: r.message, createdAt: r.created_at }
      : { id: r.id, shared: false, name: null, email: null, clinic: null, message: null, createdAt: r.created_at }),
  }
}
