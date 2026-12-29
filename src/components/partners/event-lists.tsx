import type { PartnerEventView } from '@/lib/partners/member-flow'
import { partnerEventKindLabel } from '@/lib/partners/member-flow'

function whenLabel(value: string | null): string {
  if (!value) return 'Date to be confirmed'
  return new Date(value).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/New_York',
    timeZoneName: 'short',
  })
}

export function EventLists({
  upcoming,
  replays,
  weeklyLabel,
}: {
  upcoming: PartnerEventView[]
  replays: PartnerEventView[]
  weeklyLabel: string
}) {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-[#ECE8E1] bg-white p-5">
        <p className="text-xs font-bold text-[#D66829]">The Weekly Adjustment</p>
        <h2 className="mt-1 text-xl font-bold text-[#1E2D3B]">Live every Thursday, 8 PM ET</h2>
        <p className="mt-2 text-sm text-gray-600">{weeklyLabel}. Partner guest spots show in the list below when they are scheduled.</p>
        <a href="https://instagram.com/neurochiro" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#D66829]" target="_blank" rel="noopener noreferrer">
          Watch on Instagram
        </a>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1E2D3B]">Coming up</h2>
        {upcoming.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-gray-600">No partner demos, lectures, or guest spots are scheduled yet.</p>
        ) : upcoming.map((event) => (
          <article key={event.id} className="rounded-2xl border border-[#ECE8E1] bg-white p-5">
            <p className="text-xs font-bold text-[#D66829]">{partnerEventKindLabel(event.kind)}</p>
            <h3 className="mt-1 text-lg font-bold text-[#1E2D3B]">{event.title}</h3>
            <p className="mt-1 text-sm text-gray-600">{whenLabel(event.startsAt)}{event.vendorName ? ` · ${event.vendorName}` : ''}</p>
            {event.description ? <p className="mt-2 text-sm text-gray-600">{event.description}</p> : null}
            {event.joinUrl ? (
              <a href={event.joinUrl} className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white" target="_blank" rel="noopener noreferrer">
                Join
              </a>
            ) : (
              <p className="mt-3 text-sm text-gray-500">The join link will show here when it is ready.</p>
            )}
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1E2D3B]">Replays</h2>
        {replays.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-gray-600">Replays will land here after a live demo, lecture, or Weekly Adjustment spot.</p>
        ) : replays.map((event) => (
          <article key={event.id} className="rounded-2xl border border-[#ECE8E1] bg-white p-5">
            <p className="text-xs font-bold text-[#D66829]">{partnerEventKindLabel(event.kind)}</p>
            <h3 className="mt-1 text-lg font-bold text-[#1E2D3B]">{event.title}</h3>
            <p className="mt-1 text-sm text-gray-600">{whenLabel(event.startsAt)}{event.vendorName ? ` · ${event.vendorName}` : ''}</p>
            {event.replayUrl || event.assetUrl ? (
              <a href={event.replayUrl || event.assetUrl || '#'} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#D66829]" target="_blank" rel="noopener noreferrer">
                Watch the replay
              </a>
            ) : null}
          </article>
        ))}
      </section>
    </div>
  )
}
