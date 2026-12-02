import { NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin-auth'
import { signedCopyPdf } from '@/lib/membership-agreement/copy'
import { loadAgreement } from '@/lib/membership-agreement/store'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await checkAdminAuth()
  } catch {
    return NextResponse.redirect(new URL('/login?next=/admin/agreements', process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co'))
  }
  const { id } = await params
  const row = await loadAgreement(id)
  if (!row) return new NextResponse('Not found', { status: 404 })
  const pdf = await signedCopyPdf(row)
  const filename = `NeuroChiro-Membership-Agreement-${row.fullName.replace(/[^a-z0-9]+/gi, '-')}.pdf`
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
