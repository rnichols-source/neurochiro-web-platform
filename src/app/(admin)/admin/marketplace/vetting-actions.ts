'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase-admin'
import { type SeatStatus } from '@/lib/synapse/config'
import { asLooseDb, asRow, asRows, type PostgrestError } from '@/lib/synapse/loose-db'
import { proofScore, type RatingRow } from '@/lib/synapse/seats'

function missingColumn(error: PostgrestError | null): boolean {
  if (!error) return false
  return error.code === '42703' || error.code === 'PGRST204' || error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache/i.test(error.message || '')
}

export type VettingVendor = {
  id: string
  name: string
  slug: string | null
  tier: string | null
  categories: string[] | null
  country: string | null
  vetting_status: string | null
  vetting_checklist: Record<string, boolean> | null
  vetting_notes: string | null
  best_price_pledged_at: string | null
  is_active: boolean | null
  contact_email: string | null
  website_url: string | null
}

export type VettingSeat = {
  id: string
  vendor_id: string
  category_key: string
  country: string
  tier: string
  status: string
  is_founding: boolean | null
  fee_cents: number | null
  member_count_snapshot: number | null
  reserved_until: string | null
  term_start: string | null
  term_end: string | null
  stripe_checkout_session_id: string | null
}

export type AddonOrderRow = {
  id: string
  vendor_id: string
  addon_key: string
  amount_cents: number | null
  status: string
  scheduled_for: string | null
  created_at: string
}

export async function getVettingQueue() {
  await checkAdminAuth()
  const admin = asLooseDb(createAdminClient())
  const vendors = await admin.from('vendors').select('id, name, slug, tier, categories, country, vetting_status, vetting_checklist, vetting_notes, best_price_pledged_at, is_active, contact_email, website_url').order('created_at', { ascending: false })
  const seats = await admin.from('synapse_seats').select('id, vendor_id, category_key, country, tier, status, is_founding, fee_cents, member_count_snapshot, reserved_until, term_start, term_end, stripe_checkout_session_id').order('created_at', { ascending: false })
  const orders = await admin.from('synapse_addon_orders').select('id, vendor_id, addon_key, amount_cents, status, scheduled_for, created_at').order('created_at', { ascending: false })
  return {
    vendors: missingColumn(vendors.error) ? [] : asRows<VettingVendor>(vendors.data),
    seats: missingColumn(seats.error) ? [] : asRows<VettingSeat>(seats.data),
    orders: missingColumn(orders.error) ? [] : asRows<AddonOrderRow>(orders.data),
    schemaReady: !missingColumn(seats.error),
  }
}

export async function saveVetting(vendorId: string, input: { status: string; checklist: Record<string, boolean>; notes: string }) {
  await checkAdminAuth()
  const admin = asLooseDb(createAdminClient())
  const { error } = await admin.from('vendors').update({
    vetting_status: input.status,
    vetting_checklist: input.checklist,
    vetting_notes: input.notes,
  }).eq('id', vendorId)
  if (error) return { error: missingColumn(error) ? 'Run the Synapse migration before saving vetting.' : 'Could not save vetting.' }
  revalidatePath('/admin/marketplace')
  return { success: true }
}

export async function approveSeat(input: {
  vendorId: string
  tier: 'anchor' | 'ally'
  categoryKey: string
  country: string
  founding: boolean
}) {
  await checkAdminAuth()
  void input
  return { error: 'New partner seats are closed on the 15-minute partnership call. Stripe prices for Portal Partner ($250 a month or $2,500 a year), Growth Partner ($750 a month or $7,500 a year), and Category Owner ($20,000 a year) still need to be added before a checkout link can be sent. Old Ally and Anchor prices are not used.', url: null as string | null, feeCents: null as number | null }
}

export async function createSeatCheckout(seatId: string) {
  await checkAdminAuth()
  void seatId
  return { error: 'Partner checkout is paused. Close new partners on the 15-minute partnership call. Stripe prices for Portal Partner ($250 a month or $2,500 a year), Growth Partner ($750 a month or $7,500 a year), and Category Owner ($20,000 a year) still need to be added before a checkout link can be sent. Old Ally and Anchor prices are not used.', url: null as string | null }
}

export async function setSeatStatus(seatId: string, status: SeatStatus) {
  await checkAdminAuth()
  if (!['at_risk', 'review', 'revoked', 'active', 'lapsed'].includes(status)) return { error: 'That status is not an admin action.' }
  const admin = asLooseDb(createAdminClient())
  const { data } = await admin.from('synapse_seats').select('vendor_id').eq('id', seatId).maybeSingle()
  const seat = asRow<{ vendor_id: string }>(data)
  const { error } = await admin.from('synapse_seats').update({ status }).eq('id', seatId)
  if (error) return { error: 'Could not update the seat.' }
  if (seat?.vendor_id) {
    const { count } = await admin.from('synapse_seats').select('id', { count: 'exact', head: true }).eq('vendor_id', seat.vendor_id).eq('status', 'active')
    const live = (count || 0) > 0
    await admin.from('vendors').update({ is_active: live }).eq('id', seat.vendor_id)
  }
  revalidatePath('/admin/marketplace')
  revalidatePath('/marketplace')
  return { success: true }
}

export async function scheduleAddon(orderId: string, scheduledFor: string, notes: string) {
  await checkAdminAuth()
  const admin = asLooseDb(createAdminClient())
  const when = scheduledFor ? new Date(scheduledFor).toISOString() : null
  const { error } = await admin.from('synapse_addon_orders').update({
    scheduled_for: when,
    notes: notes.trim() || null,
  }).eq('id', orderId)
  if (error) return { error: 'Could not schedule the add-on.' }
  revalidatePath('/admin/marketplace')
  return { success: true }
}

export async function seatProof(vendorId: string) {
  await checkAdminAuth()
  const admin = asLooseDb(createAdminClient())
  const { data } = await admin.from('vendor_reviews').select('rating, created_at').eq('vendor_id', vendorId)
  const rows: RatingRow[] = asRows<{ rating: number; created_at: string }>(data).map((row) => ({ rating: row.rating, createdAt: row.created_at }))
  const { data: vendor } = await admin.from('vendors').select('best_price_pledged_at').eq('id', vendorId).maybeSingle()
  return { proof: proofScore(rows, new Date()), pledgedAt: asRow<{ best_price_pledged_at: string | null }>(vendor)?.best_price_pledged_at || null }
}
