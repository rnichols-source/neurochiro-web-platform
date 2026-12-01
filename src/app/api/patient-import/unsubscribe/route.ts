import { NextResponse, type NextRequest } from 'next/server'
import { closeRecord } from '@/lib/patient-import/ops'
import { readInviteToken } from '@/lib/patient-import/server'

/** RFC 8058 one-click unsubscribe from the List-Unsubscribe header. */
export async function POST(req: NextRequest) {
  const id = readInviteToken(req.nextUrl.searchParams.get('t') || '')
  if (id) await closeRecord(id, 'opted_out')
  return new NextResponse(null, { status: 200 })
}

/** A plain click goes to the confirmation page instead of acting right away. */
export async function GET(req: NextRequest) {
  const t = req.nextUrl.searchParams.get('t') || ''
  return NextResponse.redirect(new URL(`/practice-invite/${encodeURIComponent(t)}?choice=stop`, req.nextUrl.origin), 303)
}
