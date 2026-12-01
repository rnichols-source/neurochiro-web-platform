'use server'

import { revalidatePath } from 'next/cache'
import { generalEmailProvider } from '@/lib/email/provider'
import {
  AGREEMENT_TITLE,
  AGREEMENT_VERSION,
  CHECKLIST_VERSION,
  SIGN_CONFIRMATIONS,
  SUPPORT_EMAIL,
  resolveAgreementBlocks,
  validateChecklist,
  validateSignature,
  type SignatureInput,
} from '@/lib/patient-import/agreement'
import { validateRows } from '@/lib/patient-import/csv'
import { agreementFingerprint, suppressionKey } from '@/lib/patient-import/hashing'
import { renderAgreementPdf } from '@/lib/patient-import/pdf'
import { generalFromAddress, neurochiroPostalAddress, signingReady } from '@/lib/patient-import/config'
import { closeRecord } from '@/lib/patient-import/ops'
import {
  agreementIsCurrent,
  patientDb,
  formatEt,
  loadCurrentAgreement,
  loadImportViewer,
  logEvent,
  requestMeta,
  schemaMissing,
} from '@/lib/patient-import/server'

type Result = { ok: true; message?: string } | { ok: false; error: string }

const PAGE = '/doctor/patient-import'

export async function signPracticeAgreement(input: SignatureInput): Promise<Result> {
  const viewer = await loadImportViewer()
  if (!viewer) return { ok: false, error: 'Sign in with your doctor login.' }
  if (!viewer.canSign) return { ok: false, error: 'Only the practice owner can sign this agreement.' }
  const ready = signingReady()
  if (!ready.ready) return { ok: false, error: ready.reason }
  const checked = validateSignature(input)
  if (!checked.ok) return checked
  const postal = neurochiroPostalAddress()
  const { hash } = agreementFingerprint(postal)
  const meta = await requestMeta()
  const admin = patientDb()
  const inserted = await admin.from('practice_data_agreements').insert({
    doctor_id: viewer.doctorId,
    signed_by: viewer.userId,
    agreement_version: AGREEMENT_VERSION,
    agreement_sha256: hash,
    practice_legal_name: checked.value.practiceLegalName,
    signer_name: checked.value.signerName,
    signer_title: checked.value.signerTitle,
    signer_email: viewer.email,
    covered_entity: checked.value.coveredEntity,
    confirmations: checked.value.confirmations,
    ip_address: meta.ip || null,
    user_agent: meta.userAgent || null,
  }).select('id, accepted_at').maybeSingle()
  if (schemaMissing(inserted.error)) return { ok: false, error: 'Patient import needs a database update first.' }
  if (!inserted.data?.id) return { ok: false, error: 'We could not save your signature. Try again.' }
  const agreementId = inserted.data.id as string
  await logEvent({ doctorId: viewer.doctorId, actorId: viewer.userId, event: 'agreement_signed', detail: { version: AGREEMENT_VERSION, sha256: hash } })

  // Signed PDF: stored privately, then emailed to the signer and to NeuroChiro. No patient data in it.
  const pdf = await renderAgreementPdf(resolveAgreementBlocks(postal), {
    practiceLegalName: checked.value.practiceLegalName,
    clinicName: viewer.clinicName,
    signerName: checked.value.signerName,
    signerTitle: checked.value.signerTitle,
    signerEmail: viewer.email,
    coveredEntity: checked.value.coveredEntity,
    confirmations: SIGN_CONFIRMATIONS.map((c) => c.label),
    acceptedAtEt: formatEt(inserted.data.accepted_at),
    ipAddress: meta.ip,
    userAgent: meta.userAgent,
    userId: viewer.userId,
    agreementSha256: hash,
    agreementId,
  })
  const path = `${viewer.doctorId}/${agreementId}.pdf`
  const stored = await admin.storage.from('practice-agreements').upload(path, Buffer.from(pdf), { contentType: 'application/pdf', upsert: false })
  if (!stored.error) await admin.from('practice_data_agreements').update({ pdf_path: path }).eq('id', agreementId)

  const sent = await generalEmailProvider().send({
    from: generalFromAddress(),
    to: [viewer.email, SUPPORT_EMAIL].filter(Boolean),
    replyTo: SUPPORT_EMAIL,
    subject: `Your signed ${AGREEMENT_TITLE}`,
    text: `Thanks for signing. Your copy of the ${AGREEMENT_TITLE} (${AGREEMENT_VERSION}) is attached.\n\nSigned by ${checked.value.signerName}, ${checked.value.signerTitle}, for ${checked.value.practiceLegalName} on ${formatEt(inserted.data.accepted_at)}.\n\nYou can download it again any time from Patient import in your NeuroChiro portal.\n\nneurochiro.co`,
    attachments: [{ filename: 'NeuroChiro_Practice_Member_Data_Agreement_signed.pdf', content: pdf, contentType: 'application/pdf' }],
  })
  if (sent.ok) await admin.from('practice_data_agreements').update({ pdf_emailed_at: new Date().toISOString() }).eq('id', agreementId)
  revalidatePath(PAGE)
  return { ok: true, message: sent.ok ? 'Signed. A copy is on its way to your email.' : 'Signed. You can download your copy below.' }
}

export async function uploadPatientRows(input: {
  rows: Record<string, unknown>[]
  checklist: Record<string, unknown>
  fileSha256?: string
}): Promise<Result & { added?: number; skipped?: number; duplicates?: number }> {
  const viewer = await loadImportViewer()
  if (!viewer) return { ok: false, error: 'Sign in with your doctor login.' }
  if (!viewer.canImport) return { ok: false, error: 'Only the practice owner can import patients.' }
  const ready = signingReady()
  if (!ready.ready) return { ok: false, error: ready.reason }
  const current = await loadCurrentAgreement(viewer.doctorId)
  if (current.missing) return { ok: false, error: 'Patient import needs a database update first.' }
  if (!agreementIsCurrent(current.row)) return { ok: false, error: 'Sign the current agreement before you upload.' }
  const checklist = validateChecklist(input.checklist)
  if (!checklist.ok) return checklist
  const rows = Array.isArray(input.rows) ? input.rows : []
  const validated = validateRows(rows)
  if (!validated.ok) return validated
  const fileSha = /^[0-9a-f]{64}$/.test(String(input.fileSha256 || '')) ? String(input.fileSha256) : null
  const admin = patientDb()

  // Skip anyone who opted out before, and anyone already on this office's list.
  const keys = validated.rows.flatMap((r) => [suppressionKey('email', r.email), ...(r.mobile_phone ? [suppressionKey('phone', r.mobile_phone)] : [])])
  const suppressed = new Set<string>()
  for (let i = 0; i < keys.length; i += 200) {
    const chunk = await admin.from('patient_import_suppressions').select('key_sha256').in('key_sha256', keys.slice(i, i + 200))
    for (const row of chunk.data || []) suppressed.add(row.key_sha256)
  }
  const existing = new Set<string>()
  const emails = validated.rows.map((r) => r.email)
  for (let i = 0; i < emails.length; i += 200) {
    const chunk = await admin.from('patient_import_records').select('email').eq('doctor_id', viewer.doctorId).in('email', emails.slice(i, i + 200))
    for (const row of chunk.data || []) if (row.email) existing.add(String(row.email).toLowerCase())
  }
  const fresh = validated.rows.filter((r) =>
    !existing.has(r.email)
    && !suppressed.has(suppressionKey('email', r.email))
    && !(r.mobile_phone && suppressed.has(suppressionKey('phone', r.mobile_phone))))

  const meta = await requestMeta()
  const batch = await admin.from('patient_import_batches').insert({
    doctor_id: viewer.doctorId,
    agreement_id: current.row!.id,
    uploaded_by: viewer.userId,
    checklist: checklist.value,
    checklist_version: CHECKLIST_VERSION,
    file_sha256: fileSha,
    row_count: rows.length,
    added_count: 0,
    skipped_count: validated.problems.length + (validated.rows.length - fresh.length),
    duplicate_count: validated.duplicates,
    ip_address: meta.ip || null,
    user_agent: meta.userAgent || null,
  }).select('id').maybeSingle()
  if (!batch.data?.id) return { ok: false, error: 'We could not start the import. Nothing was saved.' }
  let added = 0
  for (let i = 0; i < fresh.length; i += 100) {
    const chunk = fresh.slice(i, i + 100).map((r) => ({ ...r, doctor_id: viewer.doctorId, batch_id: batch.data.id, status: 'pending' }))
    const res = await admin.from('patient_import_records').insert(chunk).select('id')
    added += res.data?.length || 0
  }
  await admin.from('patient_import_batches').update({ added_count: added }).eq('id', batch.data.id)
  await logEvent({ doctorId: viewer.doctorId, actorId: viewer.userId, batchId: batch.data.id, event: 'batch_uploaded', detail: { rows: rows.length, added, skipped: validated.problems.length + (validated.rows.length - fresh.length), duplicates: validated.duplicates } })
  revalidatePath(PAGE)
  return { ok: true, added, skipped: validated.problems.length + (validated.rows.length - fresh.length), duplicates: validated.duplicates }
}

export async function removePatientRecord(recordId: string): Promise<Result> {
  const viewer = await loadImportViewer()
  if (!viewer?.canImport) return { ok: false, error: 'Only the practice owner can do this.' }
  const admin = patientDb()
  const found = await admin.from('patient_import_records').select('id, doctor_id').eq('id', recordId).maybeSingle()
  if (found.data?.doctor_id !== viewer.doctorId) return { ok: false, error: 'That patient is not on your list.' }
  await closeRecord(recordId, 'removed', viewer.userId)
  revalidatePath(PAGE)
  return { ok: true }
}

/** Ends the agreement: stops invites and wipes every record that was not activated. */
export async function endPracticeAgreement(): Promise<Result> {
  const viewer = await loadImportViewer()
  if (!viewer?.canSign) return { ok: false, error: 'Only the practice owner can do this.' }
  const admin = patientDb()
  const now = new Date().toISOString()
  await admin.from('practice_data_agreements').update({ revoked_at: now, revoked_by: viewer.userId }).eq('doctor_id', viewer.doctorId).is('revoked_at', null)
  const open = await admin.from('patient_import_records').select('id').eq('doctor_id', viewer.doctorId).in('status', ['pending', 'invited'])
  for (const rec of open.data || []) await closeRecord(rec.id, 'removed', viewer.userId)
  await logEvent({ doctorId: viewer.doctorId, actorId: viewer.userId, event: 'agreement_ended', detail: { closed: open.data?.length || 0 } })
  revalidatePath(PAGE)
  return { ok: true, message: 'Agreement ended. Invitations stopped and pending patients were deleted.' }
}
