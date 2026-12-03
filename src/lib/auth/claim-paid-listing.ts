import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { pickPaidListingToClaim, roleMayClaimListing, type ClaimableListing } from './paid-listing-claim.ts'

function exactEmail(email: string): string {
  return email.replace(/[\\%_]/g, (char) => `\\${char}`)
}

/**
 * Runs after the auth callback exchanges a code. If this login is a patient
 * (or has no profile) and its confirmed email is exactly the email on one paid,
 * unlinked doctor listing, link the listing and make the profile a doctor.
 * Tier, billing and approval fields are never changed here.
 * Returns true when a listing was linked.
 */
export async function claimPaidListingOnLogin(userId: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return false
  const admin = createAdminClient() as any
  const full = await admin.auth.admin.getUserById(userId)
  const record = full?.data?.user
  const email = typeof record?.email === 'string' ? record.email.trim().toLowerCase() : ''
  if (!email || !(record.email_confirmed_at || record.confirmed_at)) return false

  const profile = await admin.from('profiles').select('id, role').eq('id', userId).maybeSingle()
  if (profile.error) return false
  if (profile.data && !roleMayClaimListing(profile.data.role)) return false

  const owned = await admin.from('doctors').select('id').eq('user_id', userId).limit(1)
  if (owned.error || (owned.data || []).length > 0) return false

  const found = await admin
    .from('doctors')
    .select('id, email, user_id, membership_tier, paid_at, stripe_subscription_id, duplicate_of, is_test')
    .ilike('email', exactEmail(email))
  if (found.error) return false
  const doctorId = pickPaidListingToClaim((found.data || []) as ClaimableListing[], email)
  if (!doctorId) return false

  const linked = await admin.from('doctors').update({ user_id: userId }).eq('id', doctorId).is('user_id', null).select('id').maybeSingle()
  if (linked.error || !linked.data?.id) return false

  const fullName = typeof record.user_metadata?.full_name === 'string' ? record.user_metadata.full_name : null
  const saved = profile.data
    ? await admin.from('profiles').update({ role: 'doctor' }).eq('id', userId)
    : await admin.from('profiles').insert({ id: userId, email, full_name: fullName || 'New Member', role: 'doctor' })
  if (saved.error) console.error('[AUTH_CALLBACK] listing linked but role update failed', saved.error.code || 'error')
  console.log(`[AUTH_CALLBACK] Linked paid listing ${doctorId} to login ${userId}`)
  return true
}
