import 'server-only'
import { createServerSupabase } from '@/lib/supabase-server'
import { teamAccessForUser } from '@/lib/team/access'
import type { TeamPermissions } from '@/lib/team/permissions'

export type PracticeAccess = {
  userId: string
  doctorId: string
  staff: boolean
  permissions: TeamPermissions
  clinicName: string | null
  city: string | null
  state: string | null
  country: string | null
}

/** The doctor always can. A teammate needs "Send home plans" turned on. */
export function staffMaySendHomePlan(access: { staff: boolean; permissions: TeamPermissions }): boolean {
  return !access.staff || access.permissions.home_plans === true
}

export async function requirePracticeAccess(): Promise<PracticeAccess | null> {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  return practiceAccessForUser(user.id)
}

/**
 * Patient requests for one office. The doctor always gets in.
 * A teammate gets in only with "Patients and requests" turned on.
 */
export async function practiceAccessForUser(userId: string): Promise<PracticeAccess | null> {
  const access = await teamAccessForUser(userId)
  if (!access?.doctorId) return null
  if (!access.isOwner && !access.permissions.patients) return null
  return {
    userId,
    doctorId: access.doctorId,
    staff: !access.isOwner,
    permissions: access.permissions,
    clinicName: access.clinicName,
    city: access.city,
    state: access.state,
    country: access.country,
  }
}
