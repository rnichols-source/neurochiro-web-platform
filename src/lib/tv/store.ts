import 'server-only'

import { randomBytes } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase-admin'
import { isMissingRelation } from '@/lib/missing-table'
import type { TvBilling, TvStatus, TvTier } from './plans.ts'
import { MAX_PHOTOS, parseExtra, type TvIntakeExtra } from './intake-extra.ts'
import { isWifiSecurity, wifiDueForDeletion, type WifiSave, type WifiSecurity } from './wifi-fields.ts'

export const TV_LOGO_BUCKET = 'tv-logos'

export type TvSubscription = {
  id: string
  intakeToken: string
  checkoutSessionId: string
  customerId: string | null
  subscriptionId: string | null
  userId: string | null
  doctorId: string | null
  email: string
  contactName: string | null
  isMember: boolean
  tier: TvTier
  billing: TvBilling
  screens: number
  status: TvStatus
  amountTotalCents: number | null
  shippingName: string | null
  shippingAddress: TvAddress | null
  practiceName: string | null
  contactPhone: string | null
  website: string | null
  brandColors: string | null
  services: string | null
  offer: string | null
  logoPath: string | null
  /** Review link, booking link, hours, socials and photos. null until the office fills them in (or the migration runs). */
  intakeExtra: TvIntakeExtra | null
  notes: string | null
  intakeCompletedAt: string | null
  shipped: boolean
  shippedAt: string | null
  trackingNumber: string | null
  yodeckPaired: boolean
  yodeckPairedAt: string | null
  paidAt: string | null
  canceledAt: string | null
  confirmationEmailedAt: string | null
  intakeEmailedAt: string | null
  shippedEmailedAt: string | null
  trackingUrl: string | null
  yodeckPlaylist: string | null
  reminderMonth: string | null
  /** Office WiFi. The password itself is never loaded into this object: it stays encrypted in the database. */
  wifiSsid: string | null
  wifiSecurity: WifiSecurity | null
  wifiHidden: boolean
  wifiNote: string | null
  /** True while an encrypted password is stored. */
  wifiHasPassword: boolean
  wifiSubmittedAt: string | null
  wifiDeletedAt: string | null
  wifiLastRevealedAt: string | null
  wifiRevealCount: number
  createdAt: string
}

export type TvAddress = {
  line1?: string | null
  line2?: string | null
  city?: string | null
  state?: string | null
  postal_code?: string | null
  country?: string | null
}

// The generated Supabase types do not know this table until the migration is applied.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = (): any => (createAdminClient() as any).from('tv_subscriptions')

export function newIntakeToken(): string {
  return randomBytes(32).toString('base64url')
}

export function looksLikeIntakeToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{32,64}$/.test(value)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromRow(row: any): TvSubscription {
  return {
    id: row.id,
    intakeToken: row.intake_token,
    checkoutSessionId: row.stripe_checkout_session_id,
    customerId: row.stripe_customer_id ?? null,
    subscriptionId: row.stripe_subscription_id ?? null,
    userId: row.user_id ?? null,
    doctorId: row.doctor_id ?? null,
    email: row.email,
    contactName: row.contact_name ?? null,
    isMember: Boolean(row.is_member),
    tier: row.tier,
    billing: row.billing,
    screens: Number(row.screens || 1),
    status: row.status,
    amountTotalCents: row.amount_total_cents ?? null,
    shippingName: row.shipping_name ?? null,
    shippingAddress: row.shipping_address ?? null,
    practiceName: row.practice_name ?? null,
    contactPhone: row.contact_phone ?? null,
    website: row.website ?? null,
    brandColors: row.brand_colors ?? null,
    services: row.services ?? null,
    offer: row.offer ?? null,
    logoPath: row.logo_path ?? null,
    intakeExtra: row.intake_extra ? parseExtra(row.intake_extra) : null,
    notes: row.notes ?? null,
    intakeCompletedAt: row.intake_completed_at ?? null,
    shipped: Boolean(row.shipped),
    shippedAt: row.shipped_at ?? null,
    trackingNumber: row.tracking_number ?? null,
    yodeckPaired: Boolean(row.yodeck_paired),
    yodeckPairedAt: row.yodeck_paired_at ?? null,
    paidAt: row.paid_at ?? null,
    canceledAt: row.canceled_at ?? null,
    confirmationEmailedAt: row.confirmation_emailed_at ?? null,
    intakeEmailedAt: row.intake_emailed_at ?? null,
    shippedEmailedAt: row.shipped_emailed_at ?? null,
    trackingUrl: row.tracking_url ?? null,
    yodeckPlaylist: row.yodeck_playlist ?? null,
    reminderMonth: row.reminder_month ?? null,
    wifiSsid: row.wifi_ssid ?? null,
    wifiSecurity: isWifiSecurity(row.wifi_security) ? row.wifi_security : null,
    wifiHidden: Boolean(row.wifi_hidden),
    wifiNote: row.wifi_note ?? null,
    wifiHasPassword: typeof row.wifi_password_enc === 'string' && row.wifi_password_enc.length > 0,
    wifiSubmittedAt: row.wifi_submitted_at ?? null,
    wifiDeletedAt: row.wifi_deleted_at ?? null,
    wifiLastRevealedAt: row.wifi_last_revealed_at ?? null,
    wifiRevealCount: Number(row.wifi_reveal_count || 0),
    createdAt: row.created_at,
  }
}

export type NewTvCheckout = {
  checkoutSessionId: string
  customerId: string | null
  subscriptionId: string | null
  userId: string | null
  doctorId: string | null
  email: string
  contactName: string | null
  isMember: boolean
  tier: TvTier
  billing: TvBilling
  screens: number
  status: TvStatus
  amountTotalCents: number | null
  shippingName: string | null
  shippingAddress: TvAddress | null
  practiceName: string | null
  contactPhone: string | null
}

/**
 * Creates the row for a paid checkout, or returns the one that already exists (the webhook and the
 * welcome page both call this). Returns created: true only for the call that inserted it.
 */
export async function upsertTvCheckout(input: NewTvCheckout): Promise<{ row: TvSubscription; created: boolean } | { error: string }> {
  const existing = await table().select('*').eq('stripe_checkout_session_id', input.checkoutSessionId).maybeSingle()
  if (existing.error) return { error: isMissingRelation(existing.error) ? 'tables_missing' : 'read_failed' }
  if (existing.data) {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (!existing.data.stripe_subscription_id && input.subscriptionId) patch.stripe_subscription_id = input.subscriptionId
    if (!existing.data.stripe_customer_id && input.customerId) patch.stripe_customer_id = input.customerId
    if (existing.data.status === 'pending' && input.status !== 'pending') patch.status = input.status
    if (Object.keys(patch).length > 1) {
      const updated = await table().update(patch).eq('id', existing.data.id).select('*').maybeSingle()
      if (!updated.error && updated.data) return { row: fromRow(updated.data), created: false }
    }
    return { row: fromRow(existing.data), created: false }
  }
  const now = new Date().toISOString()
  const inserted = await table()
    .insert({
      intake_token: newIntakeToken(),
      stripe_checkout_session_id: input.checkoutSessionId,
      stripe_customer_id: input.customerId,
      stripe_subscription_id: input.subscriptionId,
      user_id: input.userId,
      doctor_id: input.doctorId,
      email: input.email.trim().toLowerCase(),
      contact_name: input.contactName,
      is_member: input.isMember,
      tier: input.tier,
      billing: input.billing,
      screens: input.screens,
      status: input.status,
      amount_total_cents: input.amountTotalCents,
      shipping_name: input.shippingName,
      shipping_address: input.shippingAddress,
      practice_name: input.practiceName,
      contact_phone: input.contactPhone,
      paid_at: now,
    })
    .select('*')
    .maybeSingle()
  if (inserted.error) {
    // Lost a race with the other caller: read the winner.
    if (inserted.error.code === '23505') {
      const again = await table().select('*').eq('stripe_checkout_session_id', input.checkoutSessionId).maybeSingle()
      if (again.data) return { row: fromRow(again.data), created: false }
    }
    return { error: isMissingRelation(inserted.error) ? 'tables_missing' : 'insert_failed' }
  }
  return { row: fromRow(inserted.data), created: true }
}

export async function tvByToken(token: string): Promise<TvSubscription | null> {
  if (!looksLikeIntakeToken(token)) return null
  const { data, error } = await table().select('*').eq('intake_token', token).maybeSingle()
  if (error || !data) return null
  return fromRow(data)
}

export async function tvById(id: string): Promise<TvSubscription | null> {
  const { data, error } = await table().select('*').eq('id', id).maybeSingle()
  if (error || !data) return null
  return fromRow(data)
}

export type TvEmailColumn = 'confirmation_emailed_at' | 'intake_emailed_at' | 'shipped_emailed_at'

/** Marks the first send of an email column. Returns true only for the caller that claimed it. */
export async function claimEmail(id: string, column: TvEmailColumn): Promise<boolean> {
  const { data, error } = await table().update({ [column]: new Date().toISOString() }).eq('id', id).is(column, null).select('id')
  return !error && Array.isArray(data) && data.length > 0
}

export async function releaseEmail(id: string, column: TvEmailColumn): Promise<void> {
  await table().update({ [column]: null }).eq('id', id)
}

export type TvIntake = {
  practiceName: string
  contactName: string
  contactPhone: string
  website: string | null
  screens: number
  brandColors: string | null
  services: string | null
  offer: string | null
  logoPath: string | null
  shippingName: string
  shippingAddress: TvAddress
  notes: string | null
}

export async function saveIntake(id: string, intake: TvIntake): Promise<boolean> {
  const now = new Date().toISOString()
  const patch: Record<string, unknown> = {
    practice_name: intake.practiceName,
    contact_name: intake.contactName,
    contact_phone: intake.contactPhone,
    website: intake.website,
    brand_colors: intake.brandColors,
    services: intake.services,
    offer: intake.offer,
    shipping_name: intake.shippingName,
    shipping_address: intake.shippingAddress,
    notes: intake.notes,
    intake_completed_at: now,
    updated_at: now,
  }
  if (intake.logoPath) patch.logo_path = intake.logoPath
  const { error } = await table().update(patch).eq('id', id)
  return !error
}

/** Saves the extra intake details. Returns false (and the caller keeps the plain-text copy in notes) if the column is not there yet. */
export async function saveIntakeExtra(id: string, extra: TvIntakeExtra): Promise<boolean> {
  const { error } = await table().update({ intake_extra: extra, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) console.error('[neurochiro-tv] intake extra not saved', error.code || 'error')
  return !error
}

/** Office photos for Custom slides. Same private bucket as logos. */
export async function uploadPhoto(subscriptionRowId: string, file: File, index: number): Promise<{ path: string } | { error: string }> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp']
  if (!allowed.includes(file.type)) return { error: 'Photos must be PNG, JPG or WebP files.' }
  if (file.size > 5 * 1024 * 1024) return { error: 'Each photo must be 5 MB or smaller.' }
  if (index >= MAX_PHOTOS) return { error: `Up to ${MAX_PHOTOS} photos.` }
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg')
  const path = `${subscriptionRowId}/photo-${Date.now()}-${index}.${ext}`
  const bytes = new Uint8Array(await file.arrayBuffer())
  const uploaded = await createAdminClient().storage.from(TV_LOGO_BUCKET).upload(path, bytes, { contentType: file.type, upsert: true })
  if (uploaded.error) return { error: 'A photo did not upload. Try again or email it to us.' }
  return { path }
}

export async function setSubscriptionStatus(subscriptionId: string, status: TvStatus): Promise<boolean> {
  const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() }
  if (status === 'canceled') patch.canceled_at = new Date().toISOString()
  const { data, error } = await table().update(patch).eq('stripe_subscription_id', subscriptionId).select('id')
  return !error && Array.isArray(data) && data.length > 0
}

export async function setAdminFlag(id: string, flag: 'shipped' | 'yodeck_paired', value: boolean): Promise<boolean> {
  const at = flag === 'shipped' ? 'shipped_at' : 'yodeck_paired_at'
  const { error } = await table()
    .update({ [flag]: value, [at]: value ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq('id', id)
  return !error
}

export async function listTvSubscriptions(limit = 500): Promise<{ rows: TvSubscription[]; tablesMissing: boolean }> {
  const { data, error } = await table().select('*').order('created_at', { ascending: false }).limit(limit)
  if (error) return { rows: [], tablesMissing: isMissingRelation(error) }
  return { rows: (data || []).map(fromRow), tablesMissing: false }
}

export async function tvForDoctor(doctorId: string, email: string | null): Promise<TvSubscription[]> {
  const byDoctor = await table().select('*').eq('doctor_id', doctorId).order('created_at', { ascending: false }).limit(5)
  const rows: TvSubscription[] = byDoctor.error ? [] : (byDoctor.data || []).map(fromRow)
  if (rows.length === 0 && email) {
    const byEmail = await table().select('*').eq('email', email.trim().toLowerCase()).order('created_at', { ascending: false }).limit(5)
    if (!byEmail.error) rows.push(...(byEmail.data || []).map(fromRow))
  }
  return rows
}

export async function logoSignedUrl(path: string | null): Promise<string | null> {
  if (!path) return null
  const signed = await createAdminClient().storage.from(TV_LOGO_BUCKET).createSignedUrl(path, 60 * 30)
  return signed.data?.signedUrl || null
}

export async function uploadLogo(subscriptionRowId: string, file: File): Promise<{ path: string } | { error: string }> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
  if (!allowed.includes(file.type)) return { error: 'Logo must be a PNG, JPG, WebP or SVG file.' }
  if (file.size > 3 * 1024 * 1024) return { error: 'Logo must be 3 MB or smaller.' }
  const ext = file.type === 'image/svg+xml' ? 'svg' : file.type.split('/')[1].replace('jpeg', 'jpg')
  const path = `${subscriptionRowId}/logo-${Date.now()}.${ext}`
  const bytes = new Uint8Array(await file.arrayBuffer())
  const uploaded = await createAdminClient().storage.from(TV_LOGO_BUCKET).upload(path, bytes, { contentType: file.type, upsert: true })
  if (uploaded.error) return { error: 'The logo did not upload. Try again or email it to us.' }
  return { path }
}

/** Active Custom-plan offices, for the monthly "changes due by the 20th" reminder. */
export async function listActiveCustom(limit = 500): Promise<TvSubscription[]> {
  const { data, error } = await table().select('*').eq('tier', 'custom').eq('status', 'active').limit(limit)
  return error ? [] : (data || []).map(fromRow)
}

/** Records the month a reminder went out. Returns true only for the caller that claimed it. */
export async function claimReminderMonth(id: string, month: string): Promise<boolean> {
  const { data, error } = await table()
    .update({ reminder_month: month, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(`reminder_month.is.null,reminder_month.neq.${month}`)
    .select('id')
  return !error && Array.isArray(data) && data.length > 0
}

export async function setFulfillmentText(id: string, field: 'tracking_url' | 'yodeck_playlist', value: string | null): Promise<boolean> {
  const { error } = await table().update({ [field]: value, updated_at: new Date().toISOString() }).eq('id', id)
  return !error
}

// ---- Office WiFi (intake). The password is encrypted before it reaches these functions and is never logged. ----

/** Saves the WiFi details. encryptedPassword is ciphertext only. Returns false if the columns are not there yet or the write failed. */
export async function saveWifi(id: string, wifi: WifiSave, encryptedPassword: string | null): Promise<boolean> {
  const now = new Date().toISOString()
  const patch: Record<string, unknown> = {
    wifi_ssid: wifi.ssid,
    wifi_security: wifi.security,
    wifi_hidden: wifi.hidden,
    wifi_note: wifi.note,
    updated_at: now,
  }
  if (encryptedPassword) {
    patch.wifi_password_enc = encryptedPassword
    patch.wifi_submitted_at = now
    patch.wifi_deleted_at = null
  } else if (wifi.clearPassword) {
    patch.wifi_password_enc = null
    patch.wifi_deleted_at = now
    if (wifi.ssid) patch.wifi_submitted_at = now
  } else if (wifi.ssid && wifi.security === 'Open') {
    patch.wifi_submitted_at = now
  }
  // Details re-saved without a new password keep any saved password and its original submitted time.
  const { error } = await table().update(patch).eq('id', id)
  if (error) console.error('[neurochiro-tv] wifi details not saved', error.code || 'error')
  return !error
}

/** The stored ciphertext for one office, or null. Only the admin reveal action reads this. */
export async function wifiCiphertext(id: string): Promise<string | null> {
  const { data, error } = await table().select('wifi_password_enc').eq('id', id).maybeSingle()
  if (error || !data || typeof data.wifi_password_enc !== 'string' || !data.wifi_password_enc) return null
  return data.wifi_password_enc
}

/** Audit trail for reveals: last time and a running count. The reveal itself is also written to the founder audit log. */
export async function recordWifiReveal(id: string): Promise<boolean> {
  const { data } = await table().select('wifi_reveal_count').eq('id', id).maybeSingle()
  const count = Number(data?.wifi_reveal_count || 0) + 1
  const now = new Date().toISOString()
  const { error } = await table().update({ wifi_last_revealed_at: now, wifi_reveal_count: count, updated_at: now }).eq('id', id)
  return !error
}

/** Removes the encrypted password for one office and records when. Returns true if a password was removed. */
export async function deleteWifiPassword(id: string): Promise<boolean> {
  const now = new Date().toISOString()
  const { data, error } = await table()
    .update({ wifi_password_enc: null, wifi_deleted_at: now, updated_at: now })
    .eq('id', id)
    .not('wifi_password_enc', 'is', null)
    .select('id')
  if (error) console.error('[neurochiro-tv] wifi password not deleted', error.code || 'error')
  return !error && Array.isArray(data) && data.length > 0
}

/**
 * Daily cleanup: deletes stored passwords that are 30 days old, or that were submitted before the box shipped.
 * Never throws. Returns how many passwords were removed.
 */
export async function purgeExpiredWifi(now = new Date()): Promise<number> {
  try {
    const { data, error } = await table().select('id, shipped, shipped_at, wifi_submitted_at').not('wifi_password_enc', 'is', null).limit(1000)
    if (error) return 0
    let removed = 0
    for (const row of data || []) {
      const due = wifiDueForDeletion({ wifiSubmittedAt: row.wifi_submitted_at ?? null, shipped: Boolean(row.shipped), shippedAt: row.shipped_at ?? null }, now)
      if (due && (await deleteWifiPassword(row.id))) removed += 1
    }
    return removed
  } catch {
    return 0
  }
}
