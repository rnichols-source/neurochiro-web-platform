import 'server-only'

import { isMissingColumn } from '@/lib/leads/schema'
import type { Query } from './db.ts'
import { noteSkipped, type ProfileReport } from './report.ts'

type Admin = { from: (table: string) => Query }

/** Writes a patch, dropping any column the database does not have. Throws when the update itself is refused. */
export async function writeDoctor(admin: Admin, doctorId: string, patch: Record<string, unknown>): Promise<void> {
  const current = { ...patch }
  delete current.lead_alert_phones
  delete current.email
  for (let attempt = 0; attempt < 8; attempt += 1) {
    if (Object.keys(current).length === 0) return
    const result = await admin.from('doctors').update(current).eq('id', doctorId)
    if (!result.error) return
    if (!isMissingColumn(result.error)) throw new Error('Profile update failed')
    const message = String(result.error.message || '')
    const named = message.match(/'([a-z0-9_]+)'/i)?.[1] || message.match(/column "([a-z0-9_]+)"/i)?.[1]
    if (!named || !(named in current)) throw new Error('Profile update failed')
    delete current[named]
  }
}

/**
 * Fail soft per field. Tries the whole patch first. If the database refuses it,
 * each field is written alone, so one bad value cannot block the others.
 */
export async function writeDoctorSoft(
  admin: Admin,
  doctorId: string,
  patch: Record<string, unknown>,
  report: ProfileReport,
): Promise<void> {
  if (Object.keys(patch).length === 0) return
  try {
    await writeDoctor(admin, doctorId, patch)
    return
  } catch {
    // Fall through to one field at a time.
  }
  for (const [field, value] of Object.entries(patch)) {
    try {
      await writeDoctor(admin, doctorId, { [field]: value })
    } catch {
      noteSkipped(report, field, 'the database refused this value')
      const at = report.filled.indexOf(field)
      if (at >= 0) report.filled.splice(at, 1)
    }
  }
}
