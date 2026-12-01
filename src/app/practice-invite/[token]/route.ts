import { NextResponse, type NextRequest } from 'next/server'
import { INVITE_COOKIE } from '@/lib/patient-import/invite-cookie'

/**
 * Invitation links land here. The token moves into a short-lived, httpOnly cookie and the browser is sent
 * to /practice-invite, so the token never appears in page analytics or the address bar.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const choice = req.nextUrl.searchParams.get('choice')
  const target = new URL('/practice-invite', req.nextUrl.origin)
  if (choice === 'decline' || choice === 'stop') target.searchParams.set('choice', choice)
  const res = NextResponse.redirect(target, 303)
  if (/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{20,64}$/.test(token || '')) {
    res.cookies.set(INVITE_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 })
  }
  res.headers.set('Referrer-Policy', 'no-referrer')
  res.headers.set('Cache-Control', 'no-store')
  return res
}
