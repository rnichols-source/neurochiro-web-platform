import 'server-only'

import { createAdminClient } from '@/lib/supabase-admin'
import { RETRY_START_WINDOW_MS, retryOrder, retryPlanForDoctor } from './plan.ts'
import type { GoLiveStep } from './steps.ts'

function db() {
  return createAdminClient() as any
}

export async function retryFailedGoLive(): Promise<{ doctors: number; ran: number }> {
  const stale = new Date(Date.now() - 15 * 60 * 1000).toISOString()
  await db()
    .from('doctor_go_live_steps')
    .update({
      status: 'failed',
      reason: 'Welcome claim expired before the email was sent.',
      updated_at: new Date().toISOString(),
    })
    .eq('step', 'welcome')
    .eq('status', 'pending')
    .lt('updated_at', stale)

  const failed = await db()
    .from('doctor_go_live_steps')
    .select('doctor_id')
    .eq('status', 'failed')
    .order('updated_at', { ascending: false })
    .limit(80)
  const waiting = await db()
    .from('doctor_go_live_steps')
    .select('doctor_id')
    .eq('step', 'welcome')
    .eq('status', 'skipped')
    .order('updated_at', { ascending: false })
    .limit(40)
  const ids = Array.from(new Set([
    ...(failed.data || []).map((row: { doctor_id?: string }) => String(row.doctor_id || '')),
    ...(waiting.data || []).map((row: { doctor_id?: string }) => String(row.doctor_id || '')),
  ].filter(Boolean))).slice(0, 20)
  if (!ids.length) return { doctors: 0, ran: 0 }

  const steps = await db()
    .from('doctor_go_live_steps')
    .select('doctor_id, step, status, updated_at')
    .in('doctor_id', ids)
    .order('updated_at', { ascending: false })
    .limit(400)
  const byDoctor = new Map<string, { step: string; status: string }[]>()
  const lastTouched = new Map<string, string>()
  for (const row of steps.data || []) {
    const doctorId = String(row.doctor_id || '')
    if (!doctorId) continue
    if (!lastTouched.has(doctorId)) lastTouched.set(doctorId, String(row.updated_at || ''))
    const list = byDoctor.get(doctorId) || []
    list.push({ step: String(row.step || ''), status: String(row.status || '') })
    byDoctor.set(doctorId, list)
  }

  const { runDoctorGoLive } = await import('./orchestrator')
  let ran = 0
  const started = Date.now()
  // Oldest first, so one doctor who keeps failing cannot starve the others. A run can take most of a minute and the
  // cron is cut off at 60 seconds, so a new doctor is only started in the first part of the window. The rest go next time.
  for (const [doctorId, rows] of retryOrder(byDoctor, lastTouched)) {
    const only = retryPlanForDoctor(rows)
    if (!only) continue
    if (ran > 0 && Date.now() - started > RETRY_START_WINDOW_MS) break
    await runDoctorGoLive({ doctorId, source: 'retry', only: only as GoLiveStep[] })
    ran += 1
  }
  return { doctors: byDoctor.size, ran }
}
