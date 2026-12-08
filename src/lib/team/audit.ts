import 'server-only'
import { createAdminClient } from '@/lib/supabase-admin'

export type TeamEventAction = 'invited' | 'invite_resent' | 'joined' | 'access_changed' | 'removed' | 'patient_list_uploaded'

/** Writes one line to the team log. Never throws: the log must not block the change. */
export async function logTeamEvent(input: {
  officeUserId: string
  actorUserId: string | null
  actorName: string | null
  action: TeamEventAction
  memberId?: string | null
  memberEmail?: string | null
  detail?: Record<string, unknown>
}): Promise<void> {
  try {
    const admin = createAdminClient() as any
    await admin.from('practice_team_events').insert({
      office_user_id: input.officeUserId,
      actor_user_id: input.actorUserId,
      actor_name: input.actorName,
      action: input.action,
      member_id: input.memberId || null,
      member_email: input.memberEmail || null,
      detail: input.detail || {},
    })
  } catch {
    // The table may not be applied yet. The change itself still stands.
  }
}
