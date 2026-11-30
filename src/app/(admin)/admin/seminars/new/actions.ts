'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase-admin'
import { insertFlexible } from '@/lib/seminars/write'
import { buildAdminSeminarRow, validateAdminListing, type AdminListingInput } from '@/lib/seminars/admin-listing'
import { fullLaunchSoldOut, packageGrant } from '@/lib/seminars/host-pricing'
import { fullLaunchSoldThisMonth } from '@/lib/seminars/host-access'
import { SEMINAR_HOST_TIERS } from '@/config/seminars'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- loose client for tables not in the generated types
type Db = { from: (table: string) => any }
const db = () => createAdminClient() as unknown as Db

export type HostLookup = {
  profile: { id: string; full_name: string | null; email: string | null } | null
  doctorSlug: string | null
  packages: { id: string; package_id: string; seminars_total: number; seminars_used: number; boosts_total: number | null; boosts_used: number | null; status: string; source: string | null; expires_at: string | null }[]
}

export async function lookupHost(email: string): Promise<HostLookup> {
  await checkAdminAuth()
  const clean = email.trim().toLowerCase()
  if (!clean.includes('@')) return { profile: null, doctorSlug: null, packages: [] }
  const { data: profile } = await db().from('profiles').select('id, full_name, email').ilike('email', clean).maybeSingle()
  if (!profile) return { profile: null, doctorSlug: null, packages: [] }
  const [{ data: doctor }, { data: packages }] = await Promise.all([
    db().from('doctors').select('slug').eq('user_id', profile.id).maybeSingle(),
    db().from('host_packages').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(20),
  ])
  return { profile, doctorSlug: doctor?.slug || null, packages: (packages || []).filter((row: { package_id: string }) => !String(row.package_id).startsWith('addon_')) }
}

export async function getFullLaunchStatus() {
  await checkAdminAuth()
  const sold = await fullLaunchSoldThisMonth()
  return { sold, cap: SEMINAR_HOST_TIERS.full_launch.monthlyCap, soldOut: fullLaunchSoldOut(sold) }
}

async function uniqueSlug(base: string): Promise<string> {
  const { data } = await db().from('seminars').select('slug').ilike('slug', `${base}%`).limit(50)
  const taken = new Set((data || []).map((row: { slug: string | null }) => row.slug))
  if (!taken.has(base)) return base
  for (let i = 2; i < 50; i++) {
    if (!taken.has(`${base}-${i}`)) return `${base}-${i}`
  }
  return `${base}-${Date.now()}`
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) || '').trim()
}

function num(formData: FormData, key: string): number | null {
  const value = text(formData, key)
  if (!value) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export async function createSeminarForHost(formData: FormData): Promise<{ ok: true; slug: string; published: boolean; warnings: string[] } | { ok: false; error: string }> {
  const admin = await checkAdminAuth()
  const input: AdminListingInput = {
    title: text(formData, 'title'),
    description: text(formData, 'description'),
    tagline: text(formData, 'tagline'),
    startDate: text(formData, 'start_date'),
    endDate: text(formData, 'end_date'),
    startTime: text(formData, 'start_time'),
    endTime: text(formData, 'end_time'),
    city: text(formData, 'city'),
    state: text(formData, 'state'),
    country: text(formData, 'country'),
    venueName: text(formData, 'venue_name'),
    venueAddress: text(formData, 'venue_address'),
    format: text(formData, 'format'),
    registrationLink: text(formData, 'registration_link'),
    priceFrom: num(formData, 'price_from'),
    currency: text(formData, 'currency'),
    instructorName: text(formData, 'instructor_name'),
    hostName: text(formData, 'host_name'),
    imageUrl: text(formData, 'image_url'),
    ceHours: num(formData, 'ce_hours'),
    topics: text(formData, 'topics').split(',').map((t) => t.trim()).filter(Boolean),
    tier: text(formData, 'tier'),
    paymentStatus: text(formData, 'payment_status') || 'pending',
    publish: formData.get('publish') === 'on',
  }
  const invalid = validateAdminListing(input)
  if (invalid) return { ok: false, error: invalid }

  const warnings: string[] = []
  const hostEmail = text(formData, 'host_email').toLowerCase()
  const packageId = text(formData, 'package_row_id')
  const overrideCap = formData.get('override_cap') === 'on'

  let hostId: string | null = null
  let hostSlug = ''
  if (hostEmail) {
    const { data: profile } = await db().from('profiles').select('id').ilike('email', hostEmail).maybeSingle()
    if (profile?.id) {
      hostId = profile.id
      const { data: doctor } = await db().from('doctors').select('slug').eq('user_id', profile.id).maybeSingle()
      hostSlug = doctor?.slug || ''
    } else {
      warnings.push('No account found for that host email. The listing was saved without a linked host account.')
    }
  }
  input.hostSlug = hostSlug

  // Credits: use a host package the host already has, or record one so caps and founding offers stay accurate.
  let pkg: { id: string; seminars_total: number; seminars_used: number; boosts_total: number | null; boosts_used: number | null; package_id: string } | null = null
  if (packageId) {
    const { data } = await db().from('host_packages').select('*').eq('id', packageId).maybeSingle()
    if (!data) return { ok: false, error: 'That host package was not found.' }
    if (hostId && data.user_id && data.user_id !== hostId) return { ok: false, error: 'That host package belongs to a different account.' }
    if (data.status !== 'active') return { ok: false, error: 'That host package is not active.' }
    if (Number(data.seminars_used) >= Number(data.seminars_total)) return { ok: false, error: 'That host package has no listings left.' }
    if (input.tier === 'boost' && data.package_id === 'host_partner' && Number(data.boosts_used || 0) >= Number(data.boosts_total || 0)) {
      return { ok: false, error: 'That Host Partner package has no Boosts left.' }
    }
    if (input.tier === 'full_launch' && data.package_id !== 'full_launch') {
      return { ok: false, error: 'Full Launch needs a Full Launch purchase, not this package.' }
    }
    pkg = data
  }

  if (input.tier === 'full_launch' && !pkg) {
    const soldOut = fullLaunchSoldOut(await fullLaunchSoldThisMonth())
    if (soldOut && !overrideCap) return { ok: false, error: 'Full Launch is sold out this month (2 of 2). Tick the override box to add it anyway.' }
    if (soldOut) warnings.push('Full Launch cap overridden for this month.')
  }

  const row = buildAdminSeminarRow(input)
  row.slug = await uniqueSlug(row.slug)
  if (pkg?.package_id === 'host_partner') row.payment_status = 'host_partner_credit'

  const inserted = await insertFlexible('seminars', { ...row, host_id: hostId, admin_notes: `Created by admin ${admin.email || admin.id}` })
  if (inserted.error || !inserted.data?.id) return { ok: false, error: `Could not save the seminar: ${inserted.error?.message || 'unknown error'}` }
  const seminarId = inserted.data.id

  if (pkg) {
    const patch: Record<string, number> = { seminars_used: Number(pkg.seminars_used) + 1 }
    if (input.tier === 'boost' && pkg.package_id === 'host_partner') patch.boosts_used = Number(pkg.boosts_used || 0) + 1
    const updated = await db().from('host_packages').update(patch).eq('id', pkg.id)
    if (updated.error) warnings.push(`Listing saved, but the package credit was not updated: ${updated.error.message}`)
  } else if (input.tier === 'full_launch' || input.paymentStatus === 'founding_free' || input.paymentStatus === 'paid') {
    // Record what the host got, so the Full Launch cap and the founding offer count it.
    const grant = packageGrant(input.paymentStatus === 'founding_free' ? 'listed' : (input.tier as 'listed' | 'boost' | 'full_launch'))
    const saved = await insertFlexible('host_packages', {
      user_id: hostId,
      ...grant,
      seminars_used: 1,
      boosts_used: grant.boosts_total,
      status: 'active',
      source: input.paymentStatus === 'founding_free' ? 'founding_free' : 'admin',
      seminar_id: seminarId,
      notes: `Set up by admin for ${row.title}`,
    })
    if (saved.error) warnings.push(`Listing saved, but the host package record failed: ${saved.error.message}`)
  }

  if (row.is_featured && row.featured_until) {
    const featured = await insertFlexible('seminar_featured_purchases', {
      seminar_id: seminarId,
      user_id: hostId,
      starts_at: new Date().toISOString(),
      ends_at: row.featured_until,
    })
    if (featured.error) warnings.push(`Featured record not saved: ${featured.error.message}`)
  }

  if (row.location) {
    try {
      await db().from('automation_queue').insert({ event_type: 'geocode_seminar', payload: { seminarId, location: row.location } })
    } catch {
      warnings.push('Map pin geocoding was not queued.')
    }
  }

  await insertFlexible('seminar_audit_log', { seminar_id: seminarId, actor_id: admin.id, action: input.publish ? 'admin_created_published' : 'admin_created_draft', notes: `tier=${input.tier} payment=${row.payment_status}` })

  revalidatePath('/admin/seminars')
  revalidatePath('/seminars')
  revalidatePath(`/seminars/${row.slug}`)
  return { ok: true, slug: row.slug, published: input.publish, warnings }
}
