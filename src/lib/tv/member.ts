import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { getMembership } from '@/lib/portal/membership-load'
import { isDoctorMember } from '@/lib/jobs/posting-pure'
import type { TvAudience } from './plans.ts'

export type TvViewer = {
  audience: TvAudience
  signedIn: boolean
  userId: string | null
  doctorId: string | null
  email: string | null
  name: string | null
  practiceName: string | null
}

const GUEST: TvViewer = { audience: 'nonmember', signedIn: false, userId: null, doctorId: null, email: null, name: null, practiceName: null }

async function doctorFor(userId: string): Promise<{ id: string; name: string | null; practice: string | null } | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any
  const { data } = await admin.from('doctors').select('id, first_name, last_name, clinic_name').eq('user_id', userId).maybeSingle()
  if (!data) return null
  const name = [data.first_name, data.last_name].filter(Boolean).join(' ').trim()
  return { id: data.id, name: name || null, practice: data.clinic_name || null }
}

async function isMemberUser(userId: string): Promise<boolean> {
  const membership = await getMembership(userId)
  return isDoctorMember(membership.tier, membership.status)
}

/** Who is looking at /tv. Signed-in paid doctors get member prices automatically. Never throws. */
export async function tvViewer(): Promise<TvViewer> {
  try {
    const supabase = createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return GUEST
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: profile } = await (createAdminClient() as any).from('profiles').select('role').eq('id', user.id).maybeSingle()
    const doctor = await doctorFor(user.id)
    const member = profile?.role === 'doctor' && (await isMemberUser(user.id))
    return {
      audience: member ? 'member' : 'nonmember',
      signedIn: true,
      userId: user.id,
      doctorId: doctor?.id || null,
      email: user.email || null,
      name: doctor?.name || null,
      practiceName: doctor?.practice || null,
    }
  } catch {
    return GUEST
  }
}

/**
 * Signed-out checkout: a paid member can still get member prices by entering the email on their account.
 * Checkout is then locked to that email, so the receipt and the box go to the member's own address.
 */
export async function memberByEmail(email: string): Promise<{ userId: string; doctorId: string | null } | null> {
  const clean = email.trim().toLowerCase()
  if (!clean.includes('@')) return null
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = createAdminClient() as any
    const { data } = await admin.from('profiles').select('id, role').eq('email', clean).limit(1).maybeSingle()
    if (!data?.id || data.role !== 'doctor') return null
    if (!(await isMemberUser(data.id))) return null
    const doctor = await doctorFor(data.id)
    return { userId: data.id, doctorId: doctor?.id || null }
  } catch {
    return null
  }
}
