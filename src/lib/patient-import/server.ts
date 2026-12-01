import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { practiceAccessForUser } from '@/lib/doctor/practice-access'
import { AGREEMENT_VERSION } from './agreement.ts'
import { mayManagePatientImport, maySignAgreement, type RecordStatus } from './policy.ts'

/** Service-role client. Tables for this feature are not in the generated types yet. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function patientDb(): any {
  return createAdminClient()
}

export type ImportViewer = {
  userId: string
  email: string
  doctorId: string
  staff: boolean
  clinicName: string
  doctorName: string
  state: string | null
  country: string | null
  canSign: boolean
  canImport: boolean
}

export type AgreementRow = {
  id: string
  agreement_version: string
  agreement_sha256: string
  practice_legal_name: string
  signer_name: string
  signer_title: string
  signer_email: string
  covered_entity: string
  confirmations: Record<string, boolean>
  ip_address: string | null
  user_agent: string | null
  accepted_at: string
  pdf_path: string | null
  signed_by: string | null
  revoked_at: string | null
}

export type RecordRow = {
  id: string
  first_name: string | null
  last_name: string | null
  email: string | null
  mobile_phone: string | null
  status: RecordStatus
  invites_sent: number
  first_invited_at: string | null
  claimed_at: string | null
  created_at: string
}

export type BatchRow = {
  id: string
  row_count: number
  added_count: number
  skipped_count: number
  duplicate_count: number
  created_at: string
}

/** Signed-in viewer with an office. Owner check now, GB-51 permission later (see policy.ts). */
export async function loadImportViewer(): Promise<ImportViewer | null> {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const access = await practiceAccessForUser(user.id)
  if (!access?.doctorId) return null
  const admin = patientDb()
  const doctor = await admin.from('doctors').select('first_name, last_name, clinic_name').eq('id', access.doctorId).maybeSingle()
  const doctorName = [doctor.data?.first_name, doctor.data?.last_name].filter(Boolean).join(' ').trim()
  // TODO(GB-51): pass the viewer's practice permissions here once practice roles ship.
  const importAccess = { staff: access.staff, permissions: null }
  return {
    userId: user.id,
    email: user.email || '',
    doctorId: access.doctorId,
    staff: access.staff,
    clinicName: doctor.data?.clinic_name || access.clinicName || 'Your practice',
    doctorName: doctorName ? `Dr. ${doctorName}` : '',
    state: access.state,
    country: access.country,
    canSign: maySignAgreement(importAccess),
    canImport: mayManagePatientImport(importAccess),
  }
}

export function schemaMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false
  return error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache/i.test(error.message || '')
}

/** Latest unrevoked acceptance for the office, any version. */
export async function loadCurrentAgreement(doctorId: string): Promise<{ row: AgreementRow | null; missing: boolean }> {
  const admin = patientDb()
  const res = await admin
    .from('practice_data_agreements')
    .select('id, agreement_version, agreement_sha256, practice_legal_name, signer_name, signer_title, signer_email, covered_entity, confirmations, ip_address, user_agent, accepted_at, pdf_path, signed_by, revoked_at')
    .eq('doctor_id', doctorId)
    .is('revoked_at', null)
    .order('accepted_at', { ascending: false })
    .limit(1)
  if (schemaMissing(res.error)) return { row: null, missing: true }
  return { row: (res.data?.[0] as AgreementRow) || null, missing: false }
}

export function agreementIsCurrent(row: AgreementRow | null): boolean {
  return Boolean(row && row.agreement_version === AGREEMENT_VERSION && !row.revoked_at)
}

export async function loadImportLists(doctorId: string): Promise<{ records: RecordRow[]; batches: BatchRow[] }> {
  const admin = patientDb()
  const [records, batches] = await Promise.all([
    admin.from('patient_import_records')
      .select('id, first_name, last_name, email, mobile_phone, status, invites_sent, first_invited_at, claimed_at, created_at')
      .eq('doctor_id', doctorId)
      .order('created_at', { ascending: false })
      .limit(1000),
    admin.from('patient_import_batches')
      .select('id, row_count, added_count, skipped_count, duplicate_count, created_at')
      .eq('doctor_id', doctorId)
      .order('created_at', { ascending: false })
      .limit(20),
  ])
  return { records: (records.data as RecordRow[]) || [], batches: (batches.data as BatchRow[]) || [] }
}

export async function requestMeta(): Promise<{ ip: string; userAgent: string }> {
  const h = await headers()
  const ip = (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || '').trim().slice(0, 64)
  const userAgent = (h.get('user-agent') || '').slice(0, 500)
  return { ip, userAgent }
}

export async function logEvent(input: { doctorId: string | null; actorId?: string | null; recordId?: string | null; batchId?: string | null; event: string; detail?: Record<string, unknown> }) {
  const admin = patientDb()
  await admin.from('patient_import_events').insert({
    doctor_id: input.doctorId,
    actor_id: input.actorId || null,
    record_id: input.recordId || null,
    batch_id: input.batchId || null,
    event: input.event,
    detail: input.detail || {},
  })
}

/**
 * Invite links carry the record id plus an HMAC, so nothing secret is stored and reminder links
 * keep working. Needs PATIENT_IMPORT_TOKEN_SECRET (32+ random characters).
 */
function tokenSecret(): string | null {
  const v = process.env.PATIENT_IMPORT_TOKEN_SECRET || ''
  return v.length >= 32 ? v : null
}

export function inviteToken(recordId: string): string | null {
  const secret = tokenSecret()
  if (!secret) return null
  const mac = createHmac('sha256', secret).update(`pmda-invite:${recordId}`).digest('base64url').slice(0, 32)
  return `${recordId}.${mac}`
}

/** Returns the record id when the token is genuine. */
export function readInviteToken(token: string): string | null {
  const [id, mac] = String(token || '').split('.')
  if (!id || !mac || !/^[0-9a-f-]{36}$/i.test(id)) return null
  const expected = inviteToken(id)
  if (!expected) return null
  const a = Buffer.from(expected)
  const b = Buffer.from(`${id}.${mac}`)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return id
}

export function formatEt(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', dateStyle: 'long', timeStyle: 'short',
  }).format(new Date(iso)) + ' ET'
}
