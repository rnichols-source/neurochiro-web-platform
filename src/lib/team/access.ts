import 'server-only'
import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import {
  cleanPermissions,
  OWNER_PERMISSIONS,
  type TeamActor,
  type TeamPermission,
  type TeamPermissions,
} from './permissions'

/**
 * Who is signed in, which office they work for, and what they may open.
 * Read live on every call, so removing someone takes effect on their next click.
 */
export type TeamAccess = TeamActor & {
  userId: string
  email: string
  name: string
  /** The doctor's auth user id. Office rows are keyed by it. */
  officeUserId: string
  doctorId: string | null
  clinicName: string | null
  city: string | null
  state: string | null
  country: string | null
}

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Row = Record<string, unknown>

function text(row: Row | null | undefined, key: string): string | null {
  const value = row?.[key]
  return typeof value === 'string' && value.trim() ? value : null
}

export async function teamAccessForUser(userId: string, email = '', name = ''): Promise<TeamAccess | null> {
  if (!ID.test(userId)) return null
  const admin = createAdminClient() as any
  const own = await admin.from('doctors').select('id, clinic_name, city, state, country').eq('user_id', userId).limit(1)
  const doctor = Array.isArray(own.data) ? own.data[0] as Row | undefined : undefined
  if (doctor?.id) {
    return {
      isOwner: true,
      memberId: null,
      permissions: { ...OWNER_PERMISSIONS },
      userId,
      email,
      name,
      officeUserId: userId,
      doctorId: String(doctor.id),
      clinicName: text(doctor, 'clinic_name'),
      city: text(doctor, 'city'),
      state: text(doctor, 'state'),
      country: text(doctor, 'country'),
    }
  }
  const membership = await admin
    .from('kpi_office_members')
    .select('id, office_user_id, permissions, full_name, email')
    .eq('member_user_id', userId)
    .eq('status', 'active')
    .order('joined_at', { ascending: true })
    .limit(1)
  const row = Array.isArray(membership.data) ? membership.data[0] as Row | undefined : undefined
  const officeUserId = text(row, 'office_user_id')
  if (!row || !officeUserId || !ID.test(officeUserId)) return null
  const office = await admin.from('doctors').select('id, clinic_name, city, state, country').eq('user_id', officeUserId).limit(1)
  const officeDoctor = Array.isArray(office.data) ? office.data[0] as Row | undefined : undefined
  return {
    isOwner: false,
    memberId: String(row.id),
    permissions: cleanPermissions(row.permissions),
    userId,
    email: email || text(row, 'email') || '',
    name: name || text(row, 'full_name') || '',
    officeUserId,
    doctorId: officeDoctor?.id ? String(officeDoctor.id) : null,
    clinicName: text(officeDoctor, 'clinic_name'),
    city: text(officeDoctor, 'city'),
    state: text(officeDoctor, 'state'),
    country: text(officeDoctor, 'country'),
  }
}

/** The signed in person's team access, or null. */
export async function requireTeamAccess(): Promise<TeamAccess | null> {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const profile = await (supabase as any).from('profiles').select('full_name').eq('id', user.id).maybeSingle()
  const name = typeof profile.data?.full_name === 'string' ? profile.data.full_name : ''
  return teamAccessForUser(user.id, (user.email || '').toLowerCase(), name)
}

/** Team access with one area turned on. The doctor always passes. */
export async function requireTeamPermission(permission: TeamPermission): Promise<TeamAccess | null> {
  const access = await requireTeamAccess()
  if (!access) return null
  return hasPermission(access, permission) ? access : null
}

export function hasPermission(access: { isOwner: boolean; permissions: TeamPermissions }, permission: TeamPermission): boolean {
  return access.isOwner || access.permissions[permission] === true
}

/** True when this user is an active teammate somewhere (any areas). */
export async function isActiveTeammate(userId: string): Promise<boolean> {
  if (!ID.test(userId)) return false
  const admin = createAdminClient() as any
  const result = await admin.from('kpi_office_members').select('id').eq('member_user_id', userId).eq('status', 'active').limit(1)
  return !result.error && Array.isArray(result.data) && result.data.length > 0
}
