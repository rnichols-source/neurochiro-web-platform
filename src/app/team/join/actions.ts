'use server'

import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { logTeamEvent } from '@/lib/team/audit'
import { hashInviteToken, looksLikeInviteToken } from '@/lib/team/invite-token'
import { cleanName, cleanPermissions, inviteIsOpen, passwordProblem, teamHomePath } from '@/lib/team/permissions'

export type JoinResult =
  | { ok: true; next: string }
  | { ok: false; error: string; needsSignIn?: boolean }

const ENDED = 'This invite link has ended. Ask the doctor or office manager to send a new one.'

type Row = Record<string, unknown>

async function openInvite(token: string): Promise<Row | null> {
  if (!looksLikeInviteToken(token)) return null
  const admin = createAdminClient() as any
  const found = await admin
    .from('kpi_office_members')
    .select('id, office_user_id, email, full_name, permissions, status, invite_expires_at')
    .eq('invite_token_hash', hashInviteToken(token))
    .maybeSingle()
  if (found.error || !found.data) return null
  const row = found.data as Row
  if (!inviteIsOpen({ status: String(row.status), invite_expires_at: (row.invite_expires_at as string | null) ?? null }, new Date())) return null
  return row
}

/** The invite, for the join page. Null when the link is bad, used, or past 7 days. */
export async function readInvite(token: string): Promise<{ email: string; name: string | null; clinicName: string | null } | null> {
  const row = await openInvite(token)
  if (!row) return null
  const admin = createAdminClient() as any
  const office = await admin.from('doctors').select('clinic_name').eq('user_id', row.office_user_id).limit(1)
  const clinic = Array.isArray(office.data) && office.data[0]?.clinic_name ? String(office.data[0].clinic_name) : null
  return {
    email: String(row.email || ''),
    name: typeof row.full_name === 'string' ? row.full_name : null,
    clinicName: clinic,
  }
}

async function ownsDoctorListing(userId: string): Promise<boolean> {
  const admin = createAdminClient() as any
  const own = await admin.from('doctors').select('id').eq('user_id', userId).limit(1)
  return Array.isArray(own.data) && own.data.length > 0
}

async function claim(row: Row, token: string, userId: string, name: string | null): Promise<JoinResult> {
  const admin = createAdminClient() as any
  const now = new Date().toISOString()
  // The token hash and status in the filter make this a one time claim.
  const claimed = await admin
    .from('kpi_office_members')
    .update({
      member_user_id: userId,
      status: 'active',
      joined_at: now,
      invite_token_hash: null,
      invite_expires_at: null,
      ...(name ? { full_name: name } : {}),
      updated_at: now,
    })
    .eq('id', row.id)
    .eq('invite_token_hash', hashInviteToken(token))
    .eq('status', 'invited')
    .select('id, permissions')
  const saved = Array.isArray(claimed.data) ? claimed.data[0] : null
  if (claimed.error || !saved) return { ok: false, error: ENDED }
  await logTeamEvent({
    officeUserId: String(row.office_user_id),
    actorUserId: userId,
    actorName: name || String(row.full_name || row.email || ''),
    action: 'joined',
    memberId: String(row.id),
    memberEmail: String(row.email || ''),
  })
  return { ok: true, next: teamHomePath(cleanPermissions(saved.permissions)) }
}

/** Already signed in with the invited email: join the office. */
export async function joinSignedIn(token: string): Promise<JoinResult> {
  try {
    const row = await openInvite(token)
    if (!row) return { ok: false, error: ENDED }
    const supabase = createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Sign in first, then open this link again.', needsSignIn: true }
    if ((user.email || '').toLowerCase() !== String(row.email).toLowerCase()) {
      return { ok: false, error: `This invite is for ${row.email}. Sign out, then open the link again.` }
    }
    if (await ownsDoctorListing(user.id)) {
      return { ok: false, error: 'This email already has its own doctor account. Ask for the invite to go to a different email.' }
    }
    return await claim(row, token, user.id, null)
  } catch {
    return { ok: false, error: 'Something went wrong. Try again.' }
  }
}

/** New to NeuroChiro: create the login with the invited email and their own password. */
export async function joinWithNewLogin(input: { token: string; name: string; password: string }): Promise<JoinResult> {
  try {
    const row = await openInvite(input.token)
    if (!row) return { ok: false, error: ENDED }
    const name = cleanName(input.name) || (typeof row.full_name === 'string' ? row.full_name : null)
    if (!name) return { ok: false, error: 'Enter your name.' }
    const weak = passwordProblem(input.password)
    if (weak) return { ok: false, error: weak }
    const email = String(row.email).toLowerCase()
    const admin = createAdminClient() as any
    // The invite link went to this inbox, so the email is confirmed.
    const created = await admin.auth.admin.createUser({
      email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: name, role: 'office_staff' },
    })
    if (created.error || !created.data?.user?.id) {
      const message = String(created.error?.message || '')
      if (/already|registered|exists/i.test(message)) {
        return { ok: false, error: 'You already have a NeuroChiro login with this email. Sign in, and you will come back here to finish.', needsSignIn: true }
      }
      return { ok: false, error: 'Could not create your login. Try again.' }
    }
    const result = await claim(row, input.token, created.data.user.id, name)
    if (!result.ok) return result
    const supabase = createServerSupabase()
    const signedIn = await supabase.auth.signInWithPassword({ email, password: input.password })
    if (signedIn.error) return { ok: true, next: '/login' }
    return result
  } catch {
    return { ok: false, error: 'Something went wrong. Try again.' }
  }
}
