import { EventLists } from '@/components/partners/event-lists'
import { splitEvents } from '@/lib/partners/member-flow'
import { PREVIEW_EVENTS } from '@/lib/partners/preview-data'

export default function PreviewDoctorEventsPage() {
  const split = splitEvents(PREVIEW_EVENTS, new Date('2027-01-01T00:00:00.000Z'))
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-black">Events</h1>
        <p className="mt-1 text-sm text-gray-600">Live partner demos, lectures, and Weekly Adjustment spots, plus the replays.</p>
      </header>
      <EventLists upcoming={split.upcoming} replays={split.replays} weeklyLabel="Thursday · 8 PM ET" />
    </div>
  )
}
