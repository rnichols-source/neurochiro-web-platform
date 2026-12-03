import { NextRequest, NextResponse } from 'next/server'
import { sendChangesReminder, tvEmailsEnabled } from '@/lib/tv/emails'
import { countRequestsForCycle, expireEndedPromos } from '@/lib/tv/request-store'
import { cycleMonth, nextCycleStart } from '@/lib/tv/requests'
import { claimReminderMonth, listActiveCustom } from '@/lib/tv/store'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Day of the month the "spotlight due by the 20th" reminder goes to Custom offices. */
const REMINDER_DAY = 15

/**
 * NeuroChiro TV daily upkeep (9 AM ET):
 * - every day: promos past their end date are marked expired (so admin shows what to pull from Yodeck)
 * - on the 15th: Custom offices with no request yet for next month get one reminder email
 */
export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const expired = await expireEndedPromos(today)

  let reminded = 0
  if (now.getUTCDate() === REMINDER_DAY && tvEmailsEnabled()) {
    const target = nextCycleStart(now)
    const month = cycleMonth(target)
    const monthLabel = target.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long' })
    for (const row of await listActiveCustom()) {
      if ((await countRequestsForCycle(row.id, month)) > 0) continue
      if (!(await claimReminderMonth(row.id, month))) continue
      if (await sendChangesReminder(row, monthLabel)) reminded += 1
    }
  }
  return NextResponse.json({ ok: true, expired, reminded })
}
