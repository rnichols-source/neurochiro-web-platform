import PageHeader from '@/components/portal/PageHeader'
import { EventLists } from '@/components/partners/event-lists'
import { listPartnerEvents } from '@/lib/partners/member-flow-data'
import { splitEvents } from '@/lib/partners/member-flow'
import { nextWeeklyShow } from '@/lib/portal/weekly-show'

export const dynamic = 'force-dynamic'

export default async function DoctorEventsPage() {
  const { events } = await listPartnerEvents({ publishedOnly: true })
  const split = splitEvents(events)
  const nextShow = nextWeeklyShow(new Date())
  return (
    <div className="space-y-6">
      <PageHeader
        title="Events"
        description="Live partner demos, lectures, and Weekly Adjustment spots, plus the replays."
        secondary={{ label: 'Partners', href: '/doctor/partners' }}
      />
      <EventLists upcoming={split.upcoming} replays={split.replays} weeklyLabel={nextShow.label} />
    </div>
  )
}
