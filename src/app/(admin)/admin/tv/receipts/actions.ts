'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { mintOfficeCodes } from '@/lib/tv/qr-store'
import { tvById } from '@/lib/tv/store'

/** Makes the QR codes an office needs for every slide in the registry. Keeps any it already has. */
export async function mintCodesForOffice(id: string): Promise<{ ok: boolean; error?: string; count?: number }> {
  try {
    await checkAdminAuth()
  } catch {
    return { ok: false, error: 'Admin sign-in required.' }
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'Not found.' }
  const row = await tvById(id)
  if (!row) return { ok: false, error: 'Not found.' }
  const codes = await mintOfficeCodes(row)
  revalidatePath('/admin/tv/receipts')
  return codes.length > 0 ? { ok: true, count: codes.length } : { ok: false, error: 'Could not make codes. Is the QR migration applied?' }
}
