import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'
import { loadAdminActor } from '@/lib/admin-auth'
import { isAdminRole } from '@/lib/founder'
import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import {
  cleanCoordinatorName,
  grantAllowsBoard,
  hasCoordinatorClaim,
  type CoordinatorGrant,
} from './access'

export type BoardAccess = {
  user: { id: string; email?: string | null }
  kind: 'admin' | 'coordinator'
  name: string
}

/** Active grant for one user, or null. A missing table means no grants. */
export async function loadCoordinatorGrant(userId: string): Promise<CoordinatorGrant | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = createAdminClient() as any
    const { data, error } = await admin
      .from('admin_coordinators')
      .select('display_name, scopes, revoked_at')
      .eq('user_id', userId)
      .maybeSingle()
    if (error || !data) return null
    return {
      displayName: cleanCoordinatorName(data.display_name),
      scopes: Array.isArray(data.scopes) ? data.scopes.map(String) : [],
      revokedAt: data.revoked_at ? String(data.revoked_at) : null,
    }
  } catch {
    return null
  }
}

/** The coordinator flag from the verified session token, not from user-editable metadata. */
async function verifiedCoordinatorClaim(): Promise<boolean> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabase = createServerSupabase() as any
    const { data, error } = await supabase.auth.getClaims()
    if (error || !data?.claims) return false
    return hasCoordinatorClaim(data.claims.app_metadata)
  } catch {
    return false
  }
}

/**
 * Who may open the Instagram board. Admin staff always may.
 * A coordinator needs an active grant AND the verified token flag.
 */
export const getInstagramBoardAccess = cache(async (): Promise<BoardAccess | null> => {
  const actor = await loadAdminActor().catch(() => null)
  if (!actor) return null
  if (isAdminRole(actor.role)) {
    return { user: actor.user, kind: 'admin', name: actor.name || actor.user.email || 'Admin' }
  }
  const grant = await loadCoordinatorGrant(actor.user.id)
  if (!grantAllowsBoard(grant)) return null
  if (!(await verifiedCoordinatorClaim())) return null
  return { user: actor.user, kind: 'coordinator', name: grant?.displayName || actor.name || 'Coordinator' }
})

export async function requireInstagramBoardPage(): Promise<BoardAccess> {
  const access = await getInstagramBoardAccess()
  if (!access) redirect('/login?next=/admin/instagram')
  return access
}

/** For server actions on the board. Throws when the caller has no access. */
export async function checkInstagramBoardAuth(): Promise<BoardAccess> {
  const access = await getInstagramBoardAccess()
  if (!access) throw new Error('Forbidden')
  return access
}
