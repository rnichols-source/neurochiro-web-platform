import { NextResponse } from 'next/server'
import { signedCopyPdf } from '@/lib/membership-agreement/copy'
import { loadAgreementForRequest, requestByToken } from '@/lib/membership-agreement/store'
import { looksLikeToken } from '@/lib/membership-agreement/tokens'

export const dynamic = 'force-dynamic'

/** The member's own signed PDF, from their personal link. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!looksLikeToken(token)) return new NextResponse('Not found', { status: 404 })
  const request = await requestByToken(token)
  if (!request?.signedAt) return new NextResponse('Not found', { status: 404 })
  const agreement = await loadAgreementForRequest(request.id)
  if (!agreement) return new NextResponse('Not found', { status: 404 })
  const pdf = await signedCopyPdf(agreement)
  const filename = `NeuroChiro-Membership-Agreement-${agreement.fullName.replace(/[^a-z0-9]+/gi, '-')}.pdf`
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
