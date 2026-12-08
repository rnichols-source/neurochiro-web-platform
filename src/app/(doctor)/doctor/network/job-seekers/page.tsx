import { redirect } from 'next/navigation'
import { NetworkFrame } from '@/components/doctor/network-frame'
import { EmptyNote } from '@/components/doctor/chrome'
import { loadNearbyInterest } from '@/lib/community/phase-data'
import { WORK_PATH_LABELS } from '@/lib/community/phases'
import { getPortalContext } from '@/lib/portal/context'
import { ConnectButton } from '../../community-interest/connect-button'

export const dynamic = 'force-dynamic'

export default async function NetworkJobSeekersPage() {
  const ctx = await getPortalContext()
  if (!ctx) redirect('/login')
  if (ctx.role === 'patient') redirect('/portal')
  const loaded = ctx.doctor
    ? await loadNearbyInterest({ state: ctx.doctor.state, country: ctx.doctor.country })
    : { ready: true, rows: [] }
  const located = Boolean(ctx.doctor?.state || ctx.doctor?.country)

  return (
    <NetworkFrame active="/doctor/network/job-seekers">
      <div className="mt-3 space-y-3">
        <p className="text-[13px] text-[#5b6773]">They raised a hand inside Your NeuroChiro. Connecting does not share any health details.</p>
        {!ctx.doctor?.id ? <p className="text-[14px] text-[#5b6773]">A doctor profile is required.</p> : null}
        {ctx.doctor?.id && !located ? <EmptyNote title="Add your state" sentence="Add a state on your profile so people near your office can show up here." actionHref="/doctor/profile" action="Open profile" /> : null}
        {!loaded.ready ? <EmptyNote title="Nothing here yet" sentence="When someone near your office raises a hand, they show up here." /> : null}
        {loaded.ready && located && loaded.rows.length === 0 ? (
          <EmptyNote title="No one nearby yet" sentence="When someone near your office raises a hand for a CA, front desk, or student path, they show up here." />
        ) : null}
        <ul className="space-y-2">
          {loaded.rows.map((row) => (
            <li key={row.id} className="rounded-[18px] bg-white px-4 py-3">
              <p className="dp-ui text-[15px] font-extrabold text-[#15202B]">{WORK_PATH_LABELS[row.path]} · {row.place}</p>
              <p className="mt-1 text-[13px] text-[#5b6773]">{row.label}{row.email ? ` · ${row.email}` : ' · contact not shared'}</p>
              {row.note ? <p className="mt-2 text-[14px] text-[#15202B]">{row.note}</p> : null}
              <div className="mt-3">
                <ConnectButton interestId={row.id} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </NetworkFrame>
  )
}
