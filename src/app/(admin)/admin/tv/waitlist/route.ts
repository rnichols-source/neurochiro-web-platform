import { NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin-auth'
import { listWaitlist, waitlistCsv } from '@/lib/tv/waitlist-store'

export const dynamic = 'force-dynamic'

/** CSV export of the NeuroChiro TV waitlist. Admin only. */
export async function GET() {
  try {
    await checkAdminAuth()
  } catch {
    return NextResponse.redirect(new URL('/login?next=/admin/tv', process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co'))
  }
  const { rows, missingTable } = await listWaitlist()
  if (missingTable) {
    return new NextResponse('The tv_waitlist table is not set up yet. Apply supabase/migrations/20261205210000_tv_waitlist.sql first.\n', {
      status: 409,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    })
  }
  return new NextResponse(waitlistCsv(rows), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="neurochiro-tv-waitlist.csv"',
    },
  })
}
