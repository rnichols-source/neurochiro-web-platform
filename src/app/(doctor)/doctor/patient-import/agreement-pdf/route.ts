import { NextResponse, type NextRequest } from 'next/server'
import { resolveAgreementBlocks } from '@/lib/patient-import/agreement'
import { neurochiroPostalAddress } from '@/lib/patient-import/config'
import { renderAgreementPdf } from '@/lib/patient-import/pdf'
import { loadImportViewer, patientDb } from '@/lib/patient-import/server'

export const dynamic = 'force-dynamic'

/** Without ?id: unsigned copy of the current text. With ?id: the office's signed copy (owner only). */
export async function GET(req: NextRequest) {
  const viewer = await loadImportViewer()
  if (!viewer) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const id = req.nextUrl.searchParams.get('id') || ''
  if (!id) {
    const pdf = await renderAgreementPdf(resolveAgreementBlocks(neurochiroPostalAddress()), null)
    return new NextResponse(Buffer.from(pdf), { headers: { 'content-type': 'application/pdf', 'content-disposition': 'inline; filename="NeuroChiro_Practice_Member_Data_Agreement.pdf"', 'cache-control': 'private, no-store' } })
  }
  if (!viewer.canSign || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  const admin = patientDb()
  const row = await admin.from('practice_data_agreements').select('doctor_id, pdf_path').eq('id', id).maybeSingle()
  if (row.data?.doctor_id !== viewer.doctorId || !row.data?.pdf_path) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  const file = await admin.storage.from('practice-agreements').download(row.data.pdf_path)
  if (file.error || !file.data) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  return new NextResponse(Buffer.from(await file.data.arrayBuffer()), { headers: { 'content-type': 'application/pdf', 'content-disposition': 'inline; filename="NeuroChiro_Practice_Member_Data_Agreement_signed.pdf"', 'cache-control': 'private, no-store' } })
}
