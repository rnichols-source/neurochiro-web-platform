'use server'

import { createServerSupabase } from '@/lib/supabase-server'
import { createAdminClient } from '@/lib/supabase-admin'
import { isValidPart } from '@/lib/onboarding-videos/config'
import { recordPartWatched, type WatchResult } from '@/lib/onboarding-videos/server'

/** The signed in doctor's own record. Team logins have no doctor row, so they cannot record progress. */
async function currentDoctorId(): Promise<string | null> {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the admin client is untyped for these tables until types are regenerated
  const admin = createAdminClient() as any
  const doctor = await admin.from('doctors').select('id').eq('user_id', user.id).maybeSingle()
  return doctor.data?.id || null
}

export async function markVideoWatched(part: number): Promise<WatchResult> {
  if (!isValidPart(part)) return { ok: false, error: 'Unknown video.' }
  const doctorId = await currentDoctorId()
  if (!doctorId) return { ok: false, error: 'Sign in as the doctor to save progress.' }
  try {
    return await recordPartWatched(doctorId, part)
  } catch (err) {
    console.error('[onboarding-videos] markVideoWatched', err instanceof Error ? err.message : 'error')
    return { ok: false, error: 'Could not save your progress. Try again.' }
  }
}
