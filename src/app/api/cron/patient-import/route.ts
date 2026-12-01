import { NextResponse, type NextRequest } from 'next/server'
import { runPatientImportJob } from '@/lib/patient-import/ops'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

/** Daily: purge unclaimed records after 90 days, then send due invitations (dry-run unless switched on). */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const result = await runPatientImportJob()
  return NextResponse.json(result)
}
