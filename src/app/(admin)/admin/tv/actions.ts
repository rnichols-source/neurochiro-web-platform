'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { setAdminFlag } from '@/lib/tv/store'

export async function toggleTvFlag(id: string, flag: 'shipped' | 'yodeck_paired', value: boolean): Promise<{ ok: boolean; error?: string }> {
  try {
    await checkAdminAuth()
  } catch {
    return { ok: false, error: 'Admin sign-in required.' }
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'Not found.' }
  if (flag !== 'shipped' && flag !== 'yodeck_paired') return { ok: false, error: 'Unknown setting.' }
  const ok = await setAdminFlag(id, flag, Boolean(value))
  revalidatePath('/admin/tv')
  return ok ? { ok: true } : { ok: false, error: 'Could not save.' }
}
