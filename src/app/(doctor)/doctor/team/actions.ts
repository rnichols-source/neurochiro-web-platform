'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase-admin'
import { requireTeamAccess, type TeamAccess } from '@/lib/team/access'
import { logTeamEvent } from '@/lib/team/audit'
import { sendTeamInviteEmail } from '@/lib/team/invite-email'
import { newInviteToken } from '@/lib/team/invite-token'
import {
  canEditMember,
  canGrant,
  canManageTeam,
  cleanName,
  cleanPermissions,
  inviteExpiry,
  isTeamPreset,
  matchPreset,
  normalizeEmail,
  presetPermissions,
  TEAM_PERMISSIONS,
  type TeamPermissions,
  type TeamPreset,
} from '@/lib/team/permissions'

export type TeamMemberView = {
  id: string
  name: string | null
  email: string
  preset: TeamPreset
  permissions: TeamPermissions
  status: 'invited' | 'active'
  inviteExpired: boolean
  joinedAt: string | null
  canEdit: boolean
}

export type TeamEventView = {
  id: string
  at: string
  actor: string
  action: string
  member: string | null
  detail: Record<string, unknown>
}

export type TeamView =
  | {
      kind: 'manager'
      isOwner: boolean
      clinicName: string | null
      members: TeamMemberView[]
      events: TeamEventView[]
      myPermissions: TeamPermissions
      ready: boolean
    }
  | { kind: 'member'; clinicName: string | null; myPermissions: TeamPermissions }

type Result = { ok: true; message: string } | { ok: false; error: string }

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NOT_READY = 'Team logins are not turned on in the database yet. Nothing was changed.'

type Row = Record<string, unknown>

function asRows(data: unknown): Row[] {
  return Array.isArray(data) ? data as Row[] : []
}

function missingColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return error.code === '42703' || error.code === '42P01' || error.code === 'PGRST204' || /column|does not exist/i.test(error.message || '')
}

function actorName(access: TeamAccess): string {
  return access.name || access.email || (access.isOwner ? 'The doctor' : 'A teammate')
}

/** Team log detail for an invite email: whether it went out, and the email provider's error when it did not. */
function emailDetail(delivery: { sent: boolean; error: string | null }): Record<string, unknown> {
  return delivery.sent ? { emailSent: true } : { emailSent: false, emailError: delivery.error }
}

function refresh() {
  revalidatePath('/doctor/team')
  revalidatePath('/doctor/kpi')
}

async function managerOrError(): Promise<TeamAccess | { error: string }> {
  const access = await requireTeamAccess()
  if (!access) return { error: 'Sign in to manage your team.' }
  if (!canManageTeam(access)) return { error: 'Only the doctor or an office manager can change the team.' }
  return access
}

async function loadMember(officeUserId: string, memberId: string): Promise<Row | null> {
  if (!ID.test(memberId)) return null
  const admin = createAdminClient() as any
  const row = await admin
    .from('kpi_office_members')
    .select('id, email, full_name, role, permissions, status, member_user_id')
    .eq('id', memberId)
    .eq('office_user_id', officeUserId)
    .maybeSingle()
  if (row.error || !row.data) return null
  return row.data as Row
}

function changedAreas(before: TeamPermissions, after: TeamPermissions) {
  const on = TEAM_PERMISSIONS.filter((key) => after[key] && !before[key])
  const off = TEAM_PERMISSIONS.filter((key) => !after[key] && before[key])
  return { on, off }
}

export async function loadTeam(): Promise<TeamView | { error: string }> {
  const access = await requireTeamAccess()
  if (!access) return { error: 'Sign in to see your team.' }
  if (!canManageTeam(access)) {
    return { kind: 'member', clinicName: access.clinicName, myPermissions: access.permissions }
  }
  const admin = createAdminClient() as any
  const listed = await admin
    .from('kpi_office_members')
    .select('id, email, full_name, role, permissions, status, invite_expires_at, joined_at, created_at')
    .eq('office_user_id', access.officeUserId)
    .in('status', ['invited', 'active'])
    .order('created_at', { ascending: true })
  const ready = !missingColumn(listed.error)
  const now = Date.now()
  const members: TeamMemberView[] = asRows(listed.data).map((row) => {
    const permissions = cleanPermissions(row.permissions)
    const preset = isTeamPreset(row.role) ? row.role : matchPreset(permissions)
    const expires = typeof row.invite_expires_at === 'string' ? Date.parse(row.invite_expires_at) : NaN
    return {
      id: String(row.id),
      name: typeof row.full_name === 'string' ? row.full_name : null,
      email: String(row.email || ''),
      preset,
      permissions,
      status: row.status === 'active' ? 'active' : 'invited',
      inviteExpired: row.status === 'invited' && (!Number.isFinite(expires) || expires <= now),
      joinedAt: typeof row.joined_at === 'string' ? row.joined_at : null,
      canEdit: canEditMember(access, { id: String(row.id), permissions }) === null,
    }
  })
  const log = await admin
    .from('practice_team_events')
    .select('id, created_at, actor_name, action, member_email, detail')
    .eq('office_user_id', access.officeUserId)
    .order('created_at', { ascending: false })
    .limit(25)
  const events: TeamEventView[] = asRows(log.data).map((row) => ({
    id: String(row.id),
    at: String(row.created_at || ''),
    actor: String(row.actor_name || 'Someone'),
    action: String(row.action || ''),
    member: typeof row.member_email === 'string' ? row.member_email : null,
    detail: row.detail && typeof row.detail === 'object' ? row.detail as Record<string, unknown> : {},
  }))
  return {
    kind: 'manager',
    isOwner: access.isOwner,
    clinicName: access.clinicName,
    members,
    events,
    myPermissions: access.permissions,
    ready,
  }
}

function settle(presetInput: unknown, permissionsInput: unknown): { preset: TeamPreset; permissions: TeamPermissions } {
  const preset = isTeamPreset(presetInput) ? presetInput : 'custom'
  const permissions = preset === 'custom' ? cleanPermissions(permissionsInput) : presetPermissions(preset)
  return { preset: matchPreset(permissions) === preset ? preset : 'custom', permissions }
}

export async function inviteTeammate(input: { email: string; name: string; preset: string; permissions?: unknown }): Promise<Result> {
  try {
    const access = await managerOrError()
    if ('error' in access) return { ok: false, error: access.error }
    const email = normalizeEmail(input.email)
    if (!email) return { ok: false, error: 'Enter a valid email address.' }
    if (email === access.email) return { ok: false, error: 'That is your own email.' }
    const name = cleanName(input.name)
    if (!name) return { ok: false, error: 'Enter their name.' }
    const { preset, permissions } = settle(input.preset, input.permissions)
    const grant = canGrant(access, permissions)
    if (grant) return { ok: false, error: grant }

    const admin = createAdminClient() as any
    const existing = await admin
      .from('kpi_office_members')
      .select('id, status, permissions')
      .eq('office_user_id', access.officeUserId)
      .eq('email', email)
      .limit(1)
    if (missingColumn(existing.error)) return { ok: false, error: NOT_READY }
    const prior = asRows(existing.data)[0]
    if (prior && prior.status === 'active') return { ok: false, error: 'That person already has a login for your office. Change their access below.' }
    if (prior && prior.status === 'invited') {
      const edit = canEditMember(access, { id: String(prior.id), permissions: cleanPermissions(prior.permissions) })
      if (edit) return { ok: false, error: edit }
    }

    const { token, hash } = newInviteToken()
    const row = {
      office_user_id: access.officeUserId,
      email,
      full_name: name,
      role: preset,
      permissions,
      can_view_pl: permissions.pl,
      status: 'invited',
      member_user_id: null,
      invited_by: access.userId,
      invite_token_hash: hash,
      invite_expires_at: inviteExpiry(new Date()).toISOString(),
      removed_at: null,
      removed_by: null,
      updated_at: new Date().toISOString(),
    }
    let memberId = ''
    if (prior?.id) {
      const updated = await admin.from('kpi_office_members').update(row).eq('id', prior.id).eq('office_user_id', access.officeUserId)
      if (updated.error) return { ok: false, error: missingColumn(updated.error) ? NOT_READY : 'Could not save that invite. Try again.' }
      memberId = String(prior.id)
    } else {
      const inserted = await admin.from('kpi_office_members').insert(row).select('id').single()
      if (inserted.error || !inserted.data?.id) return { ok: false, error: missingColumn(inserted.error) ? NOT_READY : 'Could not save that invite. Try again.' }
      memberId = String(inserted.data.id)
    }

    const delivery = await sendTeamInviteEmail({ to: email, name, clinicName: access.clinicName, inviterName: actorName(access), token })
    await logTeamEvent({
      officeUserId: access.officeUserId,
      actorUserId: access.userId,
      actorName: actorName(access),
      action: 'invited',
      memberId,
      memberEmail: email,
      detail: { preset, areas: TEAM_PERMISSIONS.filter((key) => permissions[key]), ...emailDetail(delivery) },
    })
    refresh()
    if (!delivery.sent) return { ok: false, error: `Saved, but the email to ${email} did not go out. Tap Resend invite in a minute.` }
    return { ok: true, message: `Invite sent to ${email}. The link works for 7 days.` }
  } catch {
    return { ok: false, error: 'Could not save that invite. Try again.' }
  }
}

export async function updateTeammate(input: { id: string; preset: string; permissions?: unknown }): Promise<Result> {
  try {
    const access = await managerOrError()
    if ('error' in access) return { ok: false, error: access.error }
    const current = await loadMember(access.officeUserId, input.id)
    if (!current || (current.status !== 'active' && current.status !== 'invited')) return { ok: false, error: 'That person is not on your team.' }
    const before = cleanPermissions(current.permissions)
    const edit = canEditMember(access, { id: String(current.id), permissions: before })
    if (edit) return { ok: false, error: edit }
    const { preset, permissions } = settle(input.preset, input.permissions)
    const grant = canGrant(access, permissions)
    if (grant) return { ok: false, error: grant }
    const admin = createAdminClient() as any
    const saved = await admin
      .from('kpi_office_members')
      .update({ role: preset, permissions, can_view_pl: permissions.pl, updated_at: new Date().toISOString() })
      .eq('id', current.id)
      .eq('office_user_id', access.officeUserId)
    if (saved.error) return { ok: false, error: missingColumn(saved.error) ? NOT_READY : 'Could not save that. Try again.' }
    const diff = changedAreas(before, permissions)
    await logTeamEvent({
      officeUserId: access.officeUserId,
      actorUserId: access.userId,
      actorName: actorName(access),
      action: 'access_changed',
      memberId: String(current.id),
      memberEmail: String(current.email || ''),
      detail: { preset, turnedOn: diff.on, turnedOff: diff.off },
    })
    refresh()
    return { ok: true, message: 'Saved. It takes effect on their next click.' }
  } catch {
    return { ok: false, error: 'Could not save that. Try again.' }
  }
}

export async function removeTeammate(id: string): Promise<Result> {
  try {
    const access = await managerOrError()
    if ('error' in access) return { ok: false, error: access.error }
    const current = await loadMember(access.officeUserId, id)
    if (!current || current.status === 'removed') return { ok: false, error: 'That person is not on your team.' }
    const edit = canEditMember(access, { id: String(current.id), permissions: cleanPermissions(current.permissions) })
    if (edit) return { ok: false, error: edit }
    const admin = createAdminClient() as any
    const now = new Date().toISOString()
    const saved = await admin
      .from('kpi_office_members')
      .update({
        status: 'removed',
        removed_at: now,
        removed_by: access.userId,
        invite_token_hash: null,
        invite_expires_at: null,
        updated_at: now,
      })
      .eq('id', current.id)
      .eq('office_user_id', access.officeUserId)
    if (saved.error) return { ok: false, error: missingColumn(saved.error) ? NOT_READY : 'Could not remove that person. Try again.' }
    await logTeamEvent({
      officeUserId: access.officeUserId,
      actorUserId: access.userId,
      actorName: actorName(access),
      action: 'removed',
      memberId: String(current.id),
      memberEmail: String(current.email || ''),
      detail: { wasActive: current.status === 'active' },
    })
    refresh()
    return { ok: true, message: 'Removed. Their login no longer opens anything for your office.' }
  } catch {
    return { ok: false, error: 'Could not remove that person. Try again.' }
  }
}

export async function resendInvite(id: string): Promise<Result> {
  try {
    const access = await managerOrError()
    if ('error' in access) return { ok: false, error: access.error }
    const current = await loadMember(access.officeUserId, id)
    if (!current || current.status !== 'invited') return { ok: false, error: 'That invite is no longer open.' }
    const edit = canEditMember(access, { id: String(current.id), permissions: cleanPermissions(current.permissions) })
    if (edit) return { ok: false, error: edit }
    const { token, hash } = newInviteToken()
    const admin = createAdminClient() as any
    const saved = await admin
      .from('kpi_office_members')
      .update({ invite_token_hash: hash, invite_expires_at: inviteExpiry(new Date()).toISOString(), updated_at: new Date().toISOString() })
      .eq('id', current.id)
      .eq('office_user_id', access.officeUserId)
    if (saved.error) return { ok: false, error: missingColumn(saved.error) ? NOT_READY : 'Could not resend. Try again.' }
    const email = String(current.email || '')
    const delivery = await sendTeamInviteEmail({
      to: email,
      name: typeof current.full_name === 'string' ? current.full_name : null,
      clinicName: access.clinicName,
      inviterName: actorName(access),
      token,
    })
    await logTeamEvent({
      officeUserId: access.officeUserId,
      actorUserId: access.userId,
      actorName: actorName(access),
      action: 'invite_resent',
      memberId: String(current.id),
      memberEmail: email,
      detail: emailDetail(delivery),
    })
    refresh()
    if (!delivery.sent) return { ok: false, error: 'The email did not go out. Try again in a minute.' }
    return { ok: true, message: `New invite sent to ${email}. The old link no longer works.` }
  } catch {
    return { ok: false, error: 'Could not resend. Try again.' }
  }
}
