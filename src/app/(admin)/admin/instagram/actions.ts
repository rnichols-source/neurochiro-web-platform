'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { checkInstagramBoardAuth } from '@/lib/coordinator/server'
import { buildBackfillBatches, importIgPaste } from '@/lib/instagram/queue'
import { createAdminClient } from '@/lib/supabase-admin'

export async function importInstagramWaitlist(text: string) {
  await checkAdminAuth()
  const result = await importIgPaste(text)
  revalidatePath('/admin/instagram')
  return result
}

export async function createInstagramBackfill() {
  await checkAdminAuth()
  const result = await buildBackfillBatches()
  revalidatePath('/admin/instagram')
  return result
}

/** Admin staff and coordinators. Changes only sent_at on one board row. */
export async function markInstagramSent(itemId: string, sent: boolean) {
  await checkInstagramBoardAuth()
  if (typeof itemId !== 'string' || !/^[0-9a-f-]{36}$/i.test(itemId)) throw new Error('Bad item')
  const admin = createAdminClient() as any
  await admin.from('ig_dm_items').update({ sent_at: sent ? new Date().toISOString() : null }).eq('id', itemId)
  revalidatePath('/admin/instagram')
}
