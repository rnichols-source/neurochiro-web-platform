/**
 * Pure rules for attaching a paid doctor listing to a login whose email was
 * proven by Google (or an emailed link). No Supabase calls here.
 */

export type ClaimableListing = {
  id: string
  email: string | null
  user_id: string | null
  membership_tier: string | null
  paid_at: string | null
  stripe_subscription_id: string | null
  duplicate_of?: string | null
  is_test?: boolean | null
}

/** Roles a claim may upgrade. Students, vendors, team logins and staff are never touched. */
const UPGRADABLE_ROLES = new Set(['', 'patient'])

export function roleMayClaimListing(role: string | null | undefined): boolean {
  return UPGRADABLE_ROLES.has((role || '').trim().toLowerCase())
}

export function isPaidListing(row: ClaimableListing): boolean {
  const tier = (row.membership_tier || '').trim().toLowerCase()
  if (tier !== 'pro' && tier !== 'growth' && tier !== 'neuros') return false
  return Boolean(row.paid_at || row.stripe_subscription_id)
}

/**
 * Returns the one paid, unlinked listing whose email is exactly this login's email.
 * Returns null when there is none, or more than one (ambiguous, leave it for a person).
 */
export function pickPaidListingToClaim(rows: ClaimableListing[], loginEmail: string | null | undefined): string | null {
  const email = (loginEmail || '').trim().toLowerCase()
  if (!email.includes('@')) return null
  const matches = rows.filter((row) =>
    Boolean(row.id) &&
    !row.user_id &&
    !row.duplicate_of &&
    row.is_test !== true &&
    (row.email || '').trim().toLowerCase() === email &&
    isPaidListing(row),
  )
  return matches.length === 1 ? matches[0].id : null
}
