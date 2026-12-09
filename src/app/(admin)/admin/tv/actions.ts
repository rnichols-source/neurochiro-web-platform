'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { writeAudit } from '@/lib/founder/audit'
import { sendRequestStatusEmail, sendShippedEmail } from '@/lib/tv/emails'
import { setRequestStatus } from '@/lib/tv/request-store'
import { TV_REQUEST_STATUSES, type TvRequestStatus } from '@/lib/tv/requests'
import { deleteWifiPassword, recordWifiReveal, setAdminFlag, setFulfillmentText, tvById, wifiCiphertext } from '@/lib/tv/store'
import { decryptWifiPassword, wifiKeyFromEnv } from '@/lib/tv/wifi-crypto'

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
    // The player is set up before it ships, so the office WiFi password is no longer needed.
    await deleteWifiPassword(id)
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

async function adminUserId(): Promise<string | null> {
  try {
    const user = await checkAdminAuth()
    return user.id
  } catch {
    return null
  }
}

/**
 * Shows an office's WiFi password to a signed-in admin. Every reveal is counted and timestamped on the row and written to
 * the audit log. The password is returned to the caller once and is never logged or revalidated into a page.
 */
export async function revealTvWifiPassword(id: string): Promise<{ ok: true; password: string } | { ok: false; error: string }> {
  const actorId = await adminUserId()
  if (!actorId) return { ok: false, error: 'Admin sign-in required.' }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'Not found.' }
  const key = wifiKeyFromEnv()
  if (!key) return { ok: false, error: 'The WiFi encryption key is not set on the server, so passwords cannot be read.' }
  const stored = await wifiCiphertext(id)
  if (!stored) return { ok: false, error: 'No WiFi password is stored for this office.' }
  const password = decryptWifiPassword(stored, id, key)
  if (password === null) return { ok: false, error: 'Could not decrypt this password. The encryption key may have changed.' }
  await recordWifiReveal(id)
  await writeAudit({ actorId, action: 'tv_wifi_reveal', summary: 'Revealed an office WiFi password for NeuroChiro TV setup', targetType: 'tv_subscription', targetId: id })
  revalidatePath('/admin/tv')
  return { ok: true, password }
}

/** Removes an office's stored WiFi password now. */
export async function deleteTvWifiPassword(id: string): Promise<{ ok: boolean; error?: string }> {
  const actorId = await adminUserId()
  if (!actorId) return { ok: false, error: 'Admin sign-in required.' }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'Not found.' }
  const removed = await deleteWifiPassword(id)
  if (removed) await writeAudit({ actorId, action: 'tv_wifi_delete', summary: 'Deleted an office WiFi password for NeuroChiro TV', targetType: 'tv_subscription', targetId: id })
  revalidatePath('/admin/tv')
  return removed ? { ok: true } : { ok: false, error: 'There was no stored password to delete.' }
}
