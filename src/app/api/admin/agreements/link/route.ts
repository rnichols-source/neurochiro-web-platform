import { NextRequest, NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin-auth'
import { signingLinkForDoctor, signingLinkForEmail } from '@/lib/membership-agreement/link-service'
import { welcomeAgreementDetail, welcomeAgreementHtml, welcomeAgreementLine } from '@/lib/membership-agreement/welcome-copy'

export const dynamic = 'force-dynamic'

/**
 * Admin only. GET /api/admin/agreements/link?doctorId=<id> or ?email=<address>
 * Returns the member's personal signing link plus the welcome email block, ready to paste.
 * Creating the link sends nothing and does not mark it as sent.
 */
export async function GET(req: NextRequest) {
  try {
    await checkAdminAuth()
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
  }
  const doctorId = (req.nextUrl.searchParams.get('doctorId') || '').trim()
  const email = (req.nextUrl.searchParams.get('email') || '').trim()
  let link
  if (/^[0-9a-f-]{36}$/i.test(doctorId)) link = await signingLinkForDoctor(doctorId)
  else if (email) link = await signingLinkForEmail(email)
  else return NextResponse.json({ error: 'Pass doctorId or email.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  if ('error' in link) return NextResponse.json({ error: link.error }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  return NextResponse.json(
    {
      url: link.url,
      signed: Boolean(link.request.signedAt),
      welcome: {
        text: welcomeAgreementLine(link.url),
        detail: welcomeAgreementDetail(link.request.plan),
        html: welcomeAgreementHtml(link.url, link.request.plan),
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
