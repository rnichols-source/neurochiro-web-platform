'use server'

import { revalidatePath } from 'next/cache'
import { Resend } from 'resend'
import { checkAdminAuth } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase-admin'
import { asLooseDb, asRow } from '@/lib/synapse/loose-db'
import { TRANSACTIONAL_FROM, logResendResult } from '@/lib/email-sender'
import {
  cleanHttpUrl,
  isPartnerDeliverableKind,
  isPartnerEventKind,
  MONTHLY_EMAIL_TEST_TO,
  slugifyPartnerName,
} from '@/lib/partners/member-flow'
import { monthlyDoctorEmailHtml, monthlyEmailSendGuard, type MonthlyEmailDraft } from '@/lib/partners/monthly-email'
import { listPartnerEvents, loadMonthlyEmailDraft, loadPartnerBySlug } from '@/lib/partners/member-flow-data'
import { partnerEventKindLabel, splitEvents } from '@/lib/partners/member-flow'

function db() {
  return asLooseDb(createAdminClient())
}

export async function addPartner(input: {
  name: string
  website: string
  contactEmail: string
  shortDescription: string
  perkTitle: string
  perkCode: string
  plan: string
}): Promise<{ success: true; slug: string } | { error: string }> {
  await checkAdminAuth()
  const name = input.name.trim().slice(0, 120)
  const slug = slugifyPartnerName(name)
  const email = input.contactEmail.trim().toLowerCase().slice(0, 200)
  if (!name || !slug) return { error: 'Add the partner name.' }
  if (!email) return { error: 'Add the partner account email. The listing attaches to that login.' }
  const admin = createAdminClient()
  const db = asLooseDb(admin)
  const profile = await admin.from('profiles').select('id, email').eq('email', email).maybeSingle()
  const userId = (profile.data as { id?: string } | null)?.id
  if (!userId) return { error: 'No account uses that email yet. Ask the partner to apply, then turn the listing on here.' }

  const existing = await db.from('vendors').select('id, slug').eq('id', userId).maybeSingle()
  const current = asRow<{ id: string; slug: string | null }>(existing.data)
  const payload = {
    name,
    slug: current?.slug || slug,
    website_url: cleanHttpUrl(input.website),
    contact_email: email,
    email,
    short_description: input.shortDescription.trim().slice(0, 280) || null,
    is_active: true,
    vetting_status: 'approved',
    partner_plan: input.plan === 'annual' ? 'annual' : 'monthly',
    partner_plan_status: 'trial',
    tracking_slug: current?.slug || slug,
  }
  const write = current
    ? await db.from('vendors').update(payload).eq('id', userId)
    : await db.from('vendors').insert({ id: userId, ...payload })
  if (write.error) return { error: 'Could not save the partner listing.' }
  if (input.perkTitle.trim()) {
    await setPartnerPerk({ vendorId: userId, title: input.perkTitle, code: input.perkCode })
  }
  revalidatePath('/admin/partners')
  revalidatePath('/doctor/partners')
  return { success: true, slug: current?.slug || slug }
}

export async function setPartnerPerk(input: {
  vendorId: string
  title: string
  code: string
}): Promise<{ success: true } | { error: string }> {
  await checkAdminAuth()
  if (!input.title.trim()) return { error: 'Add the member deal.' }
  const existing = await db().from('vendor_perks').select('id').eq('vendor_id', input.vendorId).eq('active', true).limit(1)
  const row = asRow<{ id: string }>(Array.isArray(existing.data) ? existing.data[0] : existing.data)
  const payload = {
    vendor_id: input.vendorId,
    title: input.title.trim().slice(0, 160),
    description: input.title.trim().slice(0, 2000),
    code: input.code.trim().slice(0, 80) || null,
    audience: 'doctor',
    active: true,
    country: 'US',
  }
  const write = row
    ? await db().from('vendor_perks').update(payload).eq('id', row.id)
    : await db().from('vendor_perks').insert(payload)
  if (write.error) return { error: 'Could not save the perk.' }
  revalidatePath('/admin/partners')
  revalidatePath('/doctor/partners')
  return { success: true }
}

export async function setPartnerPlan(input: {
  vendorId: string
  plan: string
  status: string
  active: boolean
}): Promise<{ success: true } | { error: string }> {
  await checkAdminAuth()
  const write = await db().from('vendors').update({
    partner_plan: input.plan === 'annual' ? 'annual' : 'monthly',
    partner_plan_status: ['trial', 'active', 'paused', 'ended'].includes(input.status) ? input.status : 'trial',
    is_active: input.active,
  }).eq('id', input.vendorId)
  if (write.error) return { error: 'Could not update the plan.' }
  revalidatePath('/admin/partners')
  return { success: true }
}

export async function schedulePartnerEvent(input: {
  vendorId: string
  kind: string
  title: string
  description: string
  startsAt: string
  joinUrl: string
  replayUrl: string
  published: boolean
}): Promise<{ success: true } | { error: string }> {
  await checkAdminAuth()
  if (!isPartnerEventKind(input.kind)) return { error: 'Pick a demo, lecture, or Weekly Adjustment spot.' }
  if (!input.title.trim()) return { error: 'Add a title.' }
  const write = await db().from('partner_events').insert({
    vendor_id: input.vendorId || null,
    kind: input.kind,
    title: input.title.trim().slice(0, 180),
    description: input.description.trim().slice(0, 2000) || null,
    starts_at: input.startsAt ? new Date(input.startsAt).toISOString() : null,
    join_url: cleanHttpUrl(input.joinUrl),
    replay_url: cleanHttpUrl(input.replayUrl),
    published: input.published,
  })
  if (write.error) return { error: 'Could not save the event. Run the partner member flow migration first.' }
  revalidatePath('/admin/partners')
  revalidatePath('/doctor/events')
  return { success: true }
}

export async function saveDeliverable(input: {
  vendorId: string
  kind: string
  periodLabel: string
  scheduledFor: string
}): Promise<{ success: true } | { error: string }> {
  await checkAdminAuth()
  if (!isPartnerDeliverableKind(input.kind)) return { error: 'Pick a deliverable.' }
  if (!input.periodLabel.trim()) return { error: 'Add a period, such as January 2027.' }
  const write = await db().from('partner_deliverables').insert({
    vendor_id: input.vendorId,
    kind: input.kind,
    period_label: input.periodLabel.trim().slice(0, 80),
    scheduled_for: input.scheduledFor || null,
    status: 'planned',
  })
  if (write.error) return { error: 'Could not save the deliverable. Run the partner member flow migration first.' }
  revalidatePath('/admin/partners')
  revalidatePath('/vendor/dashboard')
  return { success: true }
}

export async function saveMonthlyEmailDraft(input: {
  id?: string
  subject: string
  previewText: string
  partnerVendorId: string
  partnerHeadline: string
  partnerBody: string
  communityNews: string
  spotlight: string
  seminarsNote: string
  scheduledFor: string
}): Promise<{ success: true; id: string } | { error: string }> {
  const user = await checkAdminAuth()
  if (!input.subject.trim()) return { error: 'Add a subject.' }
  const payload = {
    subject: input.subject.trim().slice(0, 180),
    preview_text: input.previewText.trim().slice(0, 200) || null,
    partner_vendor_id: input.partnerVendorId || null,
    partner_headline: input.partnerHeadline.trim().slice(0, 200) || null,
    partner_body: input.partnerBody.trim().slice(0, 4000) || null,
    community_news: input.communityNews.trim().slice(0, 4000) || null,
    spotlight: input.spotlight.trim().slice(0, 4000) || null,
    seminars_note: input.seminarsNote.trim().slice(0, 4000) || null,
    status: input.scheduledFor ? 'scheduled' : 'draft',
    scheduled_for: input.scheduledFor ? new Date(input.scheduledFor).toISOString() : null,
    send_enabled: false,
    created_by: user.id,
    updated_at: new Date().toISOString(),
  }
  const write = input.id
    ? await db().from('monthly_doctor_emails').update(payload).eq('id', input.id).select('id').maybeSingle()
    : await db().from('monthly_doctor_emails').insert(payload).select('id').maybeSingle()
  const row = asRow<{ id: string }>(write.data)
  if (write.error || !row) return { error: 'Could not save the draft. Run the partner member flow migration first.' }
  revalidatePath('/admin/partners/email')
  return { success: true, id: row.id }
}

async function draftToEmail(id: string): Promise<MonthlyEmailDraft | { error: string }> {
  const draft = await loadMonthlyEmailDraft(id)
  if (!draft) return { error: 'Draft not found.' }
  let partner: MonthlyEmailDraft['partner'] = null
  if (draft.partner_vendor_id) {
    const vendor = await db().from('vendors').select('name, slug').eq('id', draft.partner_vendor_id).maybeSingle()
    const row = asRow<{ name: string; slug: string | null }>(vendor.data)
    if (row?.slug) {
      const loaded = await loadPartnerBySlug(row.slug)
      partner = {
        name: row.name,
        slug: row.slug,
        perkTitle: loaded?.partner.perkTitle || null,
        headline: draft.partner_headline,
        body: draft.partner_body,
      }
    }
  }
  const events = await listPartnerEvents({ publishedOnly: true })
  const split = splitEvents(events.events)
  const toItem = (event: (typeof split.upcoming)[number]) => ({
    title: event.title,
    whenLabel: event.startsAt ? new Date(event.startsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date to be confirmed',
    kindLabel: partnerEventKindLabel(event.kind),
    href: 'https://www.neurochiro.co/doctor/events',
  })
  return {
    subject: draft.subject,
    previewText: draft.preview_text || '',
    communityNews: draft.community_news || '',
    spotlight: draft.spotlight || '',
    seminarsNote: draft.seminars_note || '',
    partner,
    events: split.upcoming.map(toItem),
    replays: split.replays.map(toItem),
  }
}

export async function sendMonthlyEmailTest(id: string): Promise<{ success: true } | { error: string }> {
  await checkAdminAuth()
  const built = await draftToEmail(id)
  if ('error' in built) return built
  const key = process.env.RESEND_API_KEY
  if (!key) return { error: 'Email is not configured.' }
  const resend = new Resend(key)
  const result = await resend.emails.send({
    from: TRANSACTIONAL_FROM,
    to: [MONTHLY_EMAIL_TEST_TO],
    subject: `[TEST] ${built.subject}`,
    html: monthlyDoctorEmailHtml(built),
  })
  const failed = logResendResult('[monthly-doctor-email-test]', result)
  if (failed) return { error: 'The test email could not be sent.' }
  return { success: true }
}

export async function sendMonthlyEmailToMembers(): Promise<{ error: string }> {
  await checkAdminAuth()
  return { error: monthlyEmailSendGuard().reason }
}
