import Link from 'next/link'
import { redirect } from 'next/navigation'
import { checkAdminAuth } from '@/lib/admin-auth'
import { BILLING_LABEL, TIER_LABEL } from '@/lib/tv/plans'
import { listOpenRequests } from '@/lib/tv/request-store'
import { KIND_LABEL } from '@/lib/tv/requests'
import { listTvSubscriptions, logoSignedUrl } from '@/lib/tv/store'
import { wifiKeyConfigured } from '@/lib/tv/wifi-crypto'
import { FlagToggle } from './FlagToggle'
import { WifiControls } from './WifiControls'
import { RequestControls, TextSetting } from './RequestControls'

export const dynamic = 'force-dynamic'

const STATUS_STYLE: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-300',
  past_due: 'bg-amber-400/15 text-amber-200',
  canceled: 'bg-red-500/15 text-red-300',
  incomplete: 'bg-white/10 text-gray-300',
  pending: 'bg-white/10 text-gray-300',
}

function day(value: string | null | undefined): string {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' })
}

export default async function AdminTvPage() {
  try {
    await checkAdminAuth()
  } catch {
    redirect('/login?next=/admin/tv')
  }
  const { rows, tablesMissing } = await listTvSubscriptions()
  const live = rows.filter((r) => r.status === 'active' || r.status === 'past_due')
  const screens = live.reduce((sum, r) => sum + r.screens, 0)
  const toShip = live.filter((r) => !r.shipped).length
  const toPair = live.filter((r) => !r.yodeckPaired).length
  const wifiKeyReady = wifiKeyConfigured()
  const requests = await listOpenRequests()
  const byId = new Map(rows.map((r) => [r.id, r]))
  const logos = await Promise.all(rows.map((r) => (r.logoPath ? logoSignedUrl(r.logoPath) : Promise.resolve(null))))

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <h1 className="font-heading text-2xl font-black text-white md:text-3xl">NeuroChiro TV</h1>
          <p className="mt-1 text-sm text-gray-400">Waiting-room TV subscriptions, intake details, shipping and Yodeck pairing.</p>
          <p className="mt-2 text-sm text-gray-300">
            {live.length} live · {screens} screen{screens === 1 ? '' : 's'} · {toShip} to ship · {toPair} to pair in Yodeck
          </p>
        </div>
        <div className="flex gap-2 self-start">
          <Link href="/admin/tv/waitlist" className="min-h-9 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/10">Waitlist CSV</Link>
          <Link href="/admin/tv/receipts" className="min-h-9 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/10">QR receipts</Link>
          <Link href="/tv" className="min-h-9 rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/10">Open public page</Link>
        </div>
      </header>

      {tablesMissing ? (
        <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
          The NeuroChiro TV table is not set up yet. Apply the neurochiro_tv migration first.
        </p>
      ) : null}

      {!wifiKeyReady ? (
        <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
          The WiFi encryption key (NEUROCHIRO_TV_WIFI_KEY) is not set on the server. Offices can still finish intake, but their WiFi passwords are not being saved and stored ones cannot be revealed. Names and notes still save.
        </p>
      ) : null}

      <section className="overflow-x-auto rounded-xl border border-white/5 bg-white/5">
        {rows.length === 0 ? (
          <div className="p-16 text-center text-sm text-gray-500">No NeuroChiro TV signups yet.</div>
        ) : (
          <table className="w-full min-w-[1180px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-gray-400">
              <tr>
                <th className="px-4 py-3 font-bold">Practice</th>
                <th className="px-4 py-3 font-bold">Member?</th>
                <th className="px-4 py-3 font-bold">Plan</th>
                <th className="px-4 py-3 font-bold">Screens</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Intake</th>
                <th className="px-4 py-3 font-bold">WiFi</th>
                <th className="px-4 py-3 font-bold">Shipped?</th>
                <th className="px-4 py-3 font-bold">Yodeck paired?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((row, index) => {
                const a = row.shippingAddress
                return (
                  <tr key={row.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{row.practiceName || row.contactName || row.email}</p>
                      <p className="text-xs text-gray-400">{row.contactName ? `${row.contactName} · ` : ''}{row.email}{row.contactPhone ? ` · ${row.contactPhone}` : ''}</p>
                      {a ? <p className="text-xs text-gray-500">{[a.line1, a.line2, a.city, a.state, a.postal_code].filter(Boolean).join(', ')}</p> : null}
                      <p className="text-xs text-gray-500">Paid {day(row.paidAt || row.createdAt)}{row.amountTotalCents != null ? ` · $${(row.amountTotalCents / 100).toLocaleString('en-US')}` : ''}</p>
                      {row.doctorId ? <Link href={`/admin/members?member=${row.doctorId}`} className="text-xs font-bold text-neuro-orange">Member profile</Link> : null}
                    </td>
                    <td className="px-4 py-3 text-gray-200">{row.isMember ? 'Member' : 'Non-member'}</td>
                    <td className="px-4 py-3 text-gray-200">{TIER_LABEL[row.tier]}<br /><span className="text-xs text-gray-400">{BILLING_LABEL[row.billing]}</span></td>
                    <td className="px-4 py-3 text-gray-200">{row.screens}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLE[row.status] || STATUS_STYLE.pending}`}>{row.status.replace('_', ' ')}</span>
                      {row.canceledAt ? <p className="mt-1 text-xs text-gray-500">{day(row.canceledAt)}</p> : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-300">
                      {row.intakeCompletedAt ? (
                        <details>
                          <summary className="cursor-pointer font-bold text-emerald-300">Done {day(row.intakeCompletedAt)}</summary>
                          <div className="mt-2 max-w-xs space-y-1 text-gray-300">
                            {row.website ? <p>Website: {row.website}</p> : null}
                            {row.tier === 'custom' ? (
                              <>
                                <p>Colors: {row.brandColors || 'n/a'}</p>
                                <p>Services: {row.services || 'n/a'}</p>
                                <p>Offer: {row.offer || 'n/a'}</p>
                                <p>Logo: {logos[index] ? <a href={logos[index] as string} target="_blank" rel="noopener noreferrer" className="font-bold text-neuro-orange">open</a> : 'not uploaded'}</p>
                              </>
                            ) : null}
                            {row.intakeExtra?.bookingUrl ? <p>Booking: {row.intakeExtra.bookingUrl}</p> : null}
                            {row.tier === 'custom' && row.intakeExtra ? (
                              <>
                                {row.intakeExtra.googleReviewUrl ? <p>Google review: {row.intakeExtra.googleReviewUrl}</p> : null}
                                {row.intakeExtra.instagramUrl ? <p>Instagram: {row.intakeExtra.instagramUrl}</p> : null}
                                {row.intakeExtra.facebookUrl ? <p>Facebook: {row.intakeExtra.facebookUrl}</p> : null}
                                {row.intakeExtra.hours ? <p className="whitespace-pre-line">Hours: {row.intakeExtra.hours}</p> : null}
                                <p>Photos: {row.intakeExtra.photoPaths.length} uploaded</p>
                              </>
                            ) : null}
                            {row.notes ? <p className="whitespace-pre-line">Notes: {row.notes}</p> : null}
                          </div>
                        </details>
                      ) : (
                        <span className="text-gray-400">Not yet</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-300">
                      {row.wifiSsid ? (
                        <div className="max-w-[16rem] space-y-1">
                          <p>Network: <span className="font-bold text-white">{row.wifiSsid}</span></p>
                          <p>Security: {row.wifiSecurity || 'n/a'}{row.wifiHidden ? ' · hidden network' : ''}</p>
                          {row.wifiHasPassword ? (
                            <p className="text-emerald-300">Password stored (encrypted){row.wifiSubmittedAt ? `, saved ${day(row.wifiSubmittedAt)}` : ''}</p>
                          ) : row.wifiDeletedAt ? (
                            <p className="text-gray-400">Password deleted {day(row.wifiDeletedAt)}</p>
                          ) : row.wifiSecurity === 'Open' ? (
                            <p className="text-gray-400">Open network, no password</p>
                          ) : (
                            <p className="text-amber-200">Password was not saved. Ask the office for it another way.</p>
                          )}
                          {row.wifiLastRevealedAt ? <p className="text-gray-500">Revealed {row.wifiRevealCount} time{row.wifiRevealCount === 1 ? '' : 's'}, last {day(row.wifiLastRevealedAt)}</p> : null}
                          {row.wifiNote ? <p className="whitespace-pre-line text-gray-400">Note: {row.wifiNote}</p> : null}
                          <WifiControls id={row.id} hasPassword={row.wifiHasPassword} />
                        </div>
                      ) : row.wifiNote ? (
                        <p className="max-w-[16rem] whitespace-pre-line text-gray-400">Note: {row.wifiNote}</p>
                      ) : (
                        <span className="text-gray-500">{row.wifiDeletedAt ? `Deleted ${day(row.wifiDeletedAt)}` : 'Not given'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <TextSetting id={row.id} field="tracking_url" initial={row.trackingUrl || ''} placeholder="Tracking link (before Shipped)" />
                      <FlagToggle id={row.id} flag="shipped" initial={row.shipped} label={`Shipped for ${row.practiceName || row.email}`} />
                      {row.shippedEmailedAt ? <p className="mt-1 text-xs text-gray-500">Setup email sent {day(row.shippedEmailedAt)}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <TextSetting id={row.id} field="yodeck_playlist" initial={row.yodeckPlaylist || ''} placeholder="Yodeck playlist name" />
                      <FlagToggle id={row.id} flag="yodeck_paired" initial={row.yodeckPaired} label={`Yodeck paired for ${row.practiceName || row.email}`} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {requests.rows.length > 0 ? (
        <section className="overflow-x-auto rounded-xl border border-white/5 bg-white/5">
          <h2 className="px-4 pt-4 font-heading text-lg font-black text-white">Promo and spotlight requests</h2>
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-gray-400">
              <tr>
                <th className="px-4 py-3 font-bold">Office</th>
                <th className="px-4 py-3 font-bold">Request</th>
                <th className="px-4 py-3 font-bold">Goes live</th>
                <th className="px-4 py-3 font-bold">Included?</th>
                <th className="px-4 py-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {requests.rows.map((req) => {
                const office = byId.get(req.tvSubscriptionId)
                return (
                  <tr key={req.id} className="align-top">
                    <td className="px-4 py-3 text-white">{office?.practiceName || office?.email || 'Unknown office'}<p className="text-xs text-gray-400">{office ? TIER_LABEL[office.tier] : ''}</p></td>
                    <td className="px-4 py-3 text-xs text-gray-300">
                      <p className="text-sm font-bold text-white">{req.title}</p>
                      <p>{KIND_LABEL[req.kind]}</p>
                      {req.whenText ? <p>When: {req.whenText}</p> : null}
                      {req.whereText ? <p>Where: {req.whereText}</p> : null}
                      {req.details ? <p>{req.details}</p> : null}
                      {req.cta ? <p>CTA: {req.cta}</p> : null}
                      {req.photoPath ? <p>Photo uploaded</p> : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-300">{req.goLiveDate}{req.endDate ? <><br />ends {req.endDate}</> : null}</td>
                    <td className="px-4 py-3 text-xs">{req.included ? <span className="text-emerald-300">Included</span> : <span className="text-amber-200">Over plan, needs a price or a no</span>}</td>
                    <td className="px-4 py-3"><RequestControls id={req.id} status={req.status} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  )
}
