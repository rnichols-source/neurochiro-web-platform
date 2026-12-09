import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { stripe } from '@/lib/stripe'
import { isPrepayPeriod, TV_PLAN_START_LABEL, TV_PREPAID_ENDS_LABEL } from '@/lib/tv/prepay'
import { TV_CONTACT_EMAIL, TV_CONTACT_MAILTO } from '@/lib/tv/contact'
import { isTvMetadata, recordTvCheckout } from '@/lib/tv/fulfill'
import { TIER_LABEL, type TvBilling } from '@/lib/tv/plans'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Welcome to NeuroChiro TV | NeuroChiro', robots: { index: false } }

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pb-20 pt-28">
      <h1 className="text-3xl font-black text-neuro-navy">{title}</h1>
      <div className="mt-4 space-y-4 text-gray-700">{children}</div>
    </main>
  )
}

export default async function TvWelcomePage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const sessionId = (await searchParams).session_id || ''
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) redirect('/tv')

  let token: string | null = null
  let paid = false
  let tier: 'branded' | 'custom' | null = null
  let isMember = false
  let billing: TvBilling | null = null
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (isTvMetadata(session.metadata) && session.status === 'complete') {
      paid = true
      const recorded = await recordTvCheckout(session)
      if ('row' in recorded) {
        token = recorded.row.intakeToken
        tier = recorded.row.tier
        isMember = recorded.row.isMember
        billing = recorded.row.billing
      }
    }
  } catch {
    // fall through to the message below
  }

  const prelaunch = isPrepayPeriod()
  const ships = prelaunch
    ? `We set up your player box and ship it in late December to the US office address you gave at checkout, so it is ready by ${TV_PLAN_START_LABEL}. Shipping is US only.`
    : 'We set up your player box and ship it to the US office address you gave at checkout. Shipping is US only.'
  const dates = prelaunch
    ? `Your plan starts ${TV_PLAN_START_LABEL}. ${billing === 'monthly' ? `Today's payment covers January 2027, and your next charge is on ${TV_PREPAID_ENDS_LABEL.monthly}.` : billing === 'annual' ? `Today's payment covers January 1, 2027 to January 1, 2028, and your next charge is on ${TV_PREPAID_ENDS_LABEL.annual}.` : ''} Nothing is charged for December.`
    : null

  if (paid) {
    return (
      <Shell title={prelaunch ? 'Your spot is reserved. Thank you!' : "You're in. Thank you!"}>
        <p>Your NeuroChiro TV payment went through{tier ? ` for ${TIER_LABEL[tier]}` : ''}.</p>
        {dates ? <p className="font-bold text-neuro-navy" data-tv-reserved-dates>{dates}</p> : null}
        <p className="font-bold text-neuro-navy">Here is what happens next:</p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            {tier === 'custom'
              ? 'Fill in your Custom intake form with your logo, colors, photos, review link, hours, socials, services and offer. We use that to build your loop.'
              : 'Fill in a short setup form with your practice details so we can set up your screen.'}
          </li>
          <li>{ships}</li>
          <li>When the box arrives, you get a setup email. Plug the player into a free HDMI port and into power, switch the TV to that input, and connect it to office Wi-Fi (or ethernet). Your loop starts on its own. We handle pairing on our side.</li>
          <li>
            You can update your card or cancel any time from your billing page
            {isMember ? ', or from the NeuroChiro TV page in your member portal' : ''}.
            {prelaunch ? ` Cancel before ${TV_PLAN_START_LABEL} for a full refund.` : ''}
          </li>
        </ol>
        {token ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/tv/intake/${token}`} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-neuro-orange px-5 font-bold text-white">
              {tier === 'custom' ? 'Add your branding' : 'Finish your setup'}
            </Link>
            <Link href={`/tv/manage/${token}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-neuro-navy/20 px-5 font-bold text-neuro-navy">
              Open your billing page
            </Link>
          </div>
        ) : (
          <p>Check your inbox for a welcome email with your setup and billing links. If it does not arrive within an hour, email <a className="font-bold text-neuro-orange-ink underline" href={TV_CONTACT_MAILTO}>{TV_CONTACT_EMAIL}</a>.</p>
        )}
        {isMember ? (
          <p>
            Members can also open <Link href="/doctor/tv" className="font-bold text-neuro-orange-ink underline">NeuroChiro TV in the member portal</Link>.
          </p>
        ) : null}
        <p>
          Questions? Email <a className="font-bold text-neuro-orange-ink underline" href={TV_CONTACT_MAILTO}>{TV_CONTACT_EMAIL}</a>.
        </p>
      </Shell>
    )
  }
  return (
    <Shell title="We could not find that checkout">
      <p>If you just paid, give it a minute and refresh this page. Otherwise you can start again from the plans page.</p>
      <Link href="/tv#pricing" className="inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-5 font-bold text-white">Back to NeuroChiro TV</Link>
    </Shell>
  )
}
