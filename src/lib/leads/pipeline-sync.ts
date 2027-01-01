import { isMissingTable } from './schema.ts'
import type { AckAction } from './outcomes.ts'

const STAGE_RANK: Record<string, number> = {
  requested: 0,
  contacted: 1,
  scheduled: 2,
  started_care: 3,
}

const CLOSED = new Set(['not_a_fit', 'no_answer', 'went_elsewhere', 'closed'])

export function pipelineStageForOutcome(action: AckAction): string | null {
  if (action === 'called') return 'contacted'
  if (action === 'booked') return 'scheduled'
  if (action === 'not_a_fit') return 'not_a_fit'
  if (action === 'unreachable') return 'no_answer'
  return null
}

/** Advance only. Never move started care backward, and never reopen a closed row. */
export function nextPipelineStage(current: string | null | undefined, desired: string | null): string | null {
  if (!desired) return null
  const stage = current || 'requested'
  if (CLOSED.has(stage)) return null
  if (CLOSED.has(desired)) return desired
  const from = STAGE_RANK[stage]
  const to = STAGE_RANK[desired]
  if (from == null || to == null) return null
  if (to <= from) return null
  return desired
}

export async function syncPipelineFromOutcome(
  db: any,
  doctorId: string,
  requestId: string,
  action: AckAction,
): Promise<void> {
  const desired = pipelineStageForOutcome(action)
  if (!desired) return
  try {
    const existing = await db
      .from('doctor_request_pipeline')
      .select('id, stage')
      .eq('source', 'contact_request')
      .eq('source_id', requestId)
      .maybeSingle()
    if (isMissingTable(existing.error)) return
    if (existing.error) {
      console.error('[LEADS] pipeline lookup failed:', existing.error.message)
      return
    }
    let id = existing.data?.id as string | undefined
    const current = (existing.data?.stage as string | undefined) || 'requested'
    if (!id) {
      const inserted = await db.from('doctor_request_pipeline').insert({
        doctor_id: doctorId,
        source: 'contact_request',
        source_id: requestId,
        stage: desired,
      }).select('id').maybeSingle()
      if (inserted.error) {
        if (!isMissingTable(inserted.error)) console.error('[LEADS] pipeline insert failed:', inserted.error.message)
        return
      }
      id = inserted.data?.id
    } else {
      const next = nextPipelineStage(current, desired)
      if (!next) return
      const updated = await db.from('doctor_request_pipeline').update({
        stage: next,
        updated_at: new Date().toISOString(),
      }).eq('id', id).eq('doctor_id', doctorId)
      if (updated.error) {
        console.error('[LEADS] pipeline update failed:', updated.error.message)
        return
      }
    }
    if (!id) return
    const event = await db.from('doctor_request_stage_events').insert({
      pipeline_id: id,
      doctor_id: doctorId,
      stage: desired,
    })
    if (event.error && !isMissingTable(event.error)) {
      console.error('[LEADS] pipeline event insert failed:', event.error.message)
    }
  } catch (err) {
    console.error('[LEADS] pipeline sync threw:', err instanceof Error ? err.message : err)
  }
}
