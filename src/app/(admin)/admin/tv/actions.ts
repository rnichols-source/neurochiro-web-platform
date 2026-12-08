'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { sendRequestStatusEmail, sendShippedEmail } from '@/lib/tv/emails'
import { setRequestStatus } from '@/lib/tv/request-store'
import { TV_REQUEST_STATUSES, type TvRequestStatus } from '@/lib/tv/requests'
import { setAdminFlag, setFulfillmentText, tvById } from '@/lib/tv/store'

async function admin(): Promise<boolean> {
  try {
    await checkAdminAuth()
    return true
  } catch {
    return false
  }
}

export async function toggleTvFlag(id: string, flag: 'shipped' | 'yodeck_paired', value: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!(await admin())) return { ok: false, error: 'Admin sign-in required.' }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'Not found.' }
  if (flag !== 'shipped' && flag !== 'yodeck_paired') return { ok: false, error: 'Unknown setting.' }
  const ok = await setAdminFlag(id, flag, Boolean(value))
  if (ok && flag === 'shipped' && value) {
    const row = await tvById(id)
    if (row) await sendShippedEmail(row)
  }
  revalidatePath('/admin/tv')
  return ok ? { ok: true } : { ok: false, error: 'Could not save.' }
}

export async function saveTvText(id: string, field: 'tracking_url' | 'yodeck_playlist', value: string): Promise<{ ok: boolean; error?: string }> {
  if (!(await admin())) return { ok: false, error: 'Admin sign-in required.' }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'Not found.' }
  if (field !== 'tracking_url' && field !== 'yodeck_playlist') return { ok: false, error: 'Unknown setting.' }
  const clean = value.trim().slice(0, 300)
  if (field === 'tracking_url' && clean && !/^https:\/\//.test(clean)) return { ok: false, error: 'Tracking link must start with https://' }
  const ok = await setFulfillmentText(id, field, clean || null)
  revalidatePath('/admin/tv')
  return ok ? { ok: true } : { ok: false, error: 'Could not save.' }
}

export async function setTvRequestStatus(id: string, status: TvRequestStatus, note: string): Promise<{ ok: boolean; error?: string }> {
  if (!(await admin())) return { ok: false, error: 'Admin sign-in required.' }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'Not found.' }
  if (!TV_REQUEST_STATUSES.includes(status)) return { ok: false, error: 'Unknown status.' }
  const req = await setRequestStatus(id, status, note.trim().slice(0, 500) || null)
  if (!req) return { ok: false, error: 'Could not save.' }
  const row = await tvById(req.tvSubscriptionId)
  if (row) await sendRequestStatusEmail(row, req)
  revalidatePath('/admin/tv')
  return { ok: true }
}
