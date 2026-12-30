'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Check, Minus, Plus } from 'lucide-react'
import {
  ANNUAL_BILLING_OPEN,
  annualPayLine,
  DEFAULT_TV_BILLING,
  BILLING_LABEL,
  dollars,
  ONE_TIME_LABEL,
  PERIOD_LABEL,
  TIER_LABEL,
  tvCardPriceLine,
  TV_MAX_SCREENS,
  TV_PRICES,
  tvQuote,
  type TvAudience,
  type TvBilling,
  type TvTier,
} from '@/lib/tv/plans'
import { foundingCounterCopy, TV_FOUNDING_CLOSES_LABEL, TV_FOUNDING_RULES, TV_SWITCH_COPY, type FoundingState } from '@/lib/tv/founding'
import { TV_CHECKOUT_CLOSED_MESSAGE } from '@/lib/tv/checkout-window'
import { nextChargeLine, TV_PLAN_START_LABEL, TV_REFUND_COPY, TV_RESERVE_HEADLINE, TV_SHIPS_COPY } from '@/lib/tv/prepay'
import { TV_CONTACT_EMAIL } from '@/lib/tv/contact'
import { flagTvMemberCheck, joinTvWaitlist, startTvCheckout } from './actions'

const SIGN_IN_HREF = '/login?next=/tv%23pricing'
const AUDIENCE_LABEL: Record<TvAudience, string> = { member: 'NeuroChiro member', nonmember: 'Not a member' }

const FEATURES: Record<TvTier, string[]> = {
  branded: [
    'A branded welcome with your practice name and your QR code',
    'The daily NeuroChiro episode',
    "Recipe of the week, stretch of the day and kids' corner",
    'Sleep, screen time and stress tips, and questions to ask your doctor',
    'The 33 chiropractic principles, explained in everyday pictures',
    'Patient QR codes: find a doctor in another city, share with a friend',
    'Player box shipped set up for you. It updates itself.',
  ],
  custom: [
    'Everything in Basic',
    'Built around your logo, colors and photos',
    'Your socials and a Google review QR code',
    'Your office hours and a booking QR code',
    'Meet the team slides and a new patient offer',
    'A fresh office news slide every month',
    'One round of changes each month (send by the 20th)',
  ],
}

export function TvPricing({
  initialAudience,
  signedIn,
  founding,
  checkoutOpen,
  prepay,
}: {
  /** 'member' only when the signed-in account is a verified active member. */
  initialAudience: TvAudience
  signedIn: boolean
  founding: FoundingState
  checkoutOpen: boolean
  prepay: boolean
}) {
  const verifiedMember = initialAudience === 'member'
  const [screens, setScreens] = useState(1)
  const [billing, setBilling] = useState<TvBilling>(DEFAULT_TV_BILLING)
  const [audience, setAudience] = useState<TvAudience>(initialAudience)
  const [email, setEmail] = useState('')
  const [memberBlocked, setMemberBlocked] = useState(false)
  const [flagMsg, setFlagMsg] = useState<string | null>(null)
  const [waitOpen, setWaitOpen] = useState(false)
  const [waitEmail, setWaitEmail] = useState('')
  const [waitMsg, setWaitMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingTier, setPendingTier] = useState<TvTier | null>(null)
  const [isPending, startTransition] = useTransition()

  const memberPrices = audience === 'member'
  const foundingNow = founding.open
  const rateName = foundingNow ? (memberPrices ? 'founding' : 'nonmemberFounding') : memberPrices ? 'member' : 'nonmember'
  const period = PERIOD_LABEL[billing]
  const extraRate = billing === 'annual' ? TV_PRICES.extraScreenAnnual : TV_PRICES.extraScreenMonthly
  const needsMemberEmail = memberPrices && !verifiedMember

  function pickAudience(next: TvAudience) {
    setAudience(next)
    setError(null)
    setMemberBlocked(false)
    setFlagMsg(null)
  }

  function checkout(tier: TvTier) {
    if (!checkoutOpen) {
      setError(TV_CHECKOUT_CLOSED_MESSAGE)
      return
    }
    setError(null)
    setMemberBlocked(false)
    setPendingTier(tier)
    startTransition(async () => {
      const result = await startTvCheckout({ tier, screens, billing, audience, email: needsMemberEmail ? email : undefined })
      if ('url' in result) {
        window.location.href = result.url
        return
      }
      setError(result.error)
      setMemberBlocked(Boolean(result.needsMemberSignIn))
      setPendingTier(null)
    })
  }

  function flagMiss() {
    setFlagMsg(null)
    startTransition(async () => {
      const result = await flagTvMemberCheck({ email, note: 'Picked member pricing on /tv but the membership could not be confirmed.' })
      if ('ok' in result) setFlagMsg(`Thanks. We will look into it and write you back from ${TV_CONTACT_EMAIL}. You have not been charged.`)
      else setFlagMsg(result.error)
    })
  }

  function joinWaitlist() {
    setWaitMsg(null)
    startTransition(async () => {
      const result = await joinTvWaitlist({ email: waitEmail })
      if ('ok' in result) setWaitMsg(result.already ? 'You are already on the list. We will keep you posted.' : 'Thanks. We will keep you posted.')
      else setWaitMsg(result.error)
    })
  }

  const toggleClass = (on: boolean) => `min-h-11 rounded-full px-5 text-sm font-bold ${on ? 'bg-neuro-navy text-white' : 'text-neuro-navy'}`

  return (
    <div data-tv-checkout={checkoutOpen ? 'open' : 'closed'} data-tv-prepay={prepay ? 'yes' : 'no'}>
      <div className="mx-auto max-w-3xl rounded-3xl bg-neuro-navy p-6 text-center text-white ring-2 ring-neuro-orange" data-tv-founding={founding.reason}>
        <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">Founding offer</p>
        <p className="mt-2 text-3xl font-black text-white md:text-4xl" data-tv-founding-counter>{foundingCounterCopy(founding)}</p>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-white/75">
          {prepay ? `${TV_RESERVE_HEADLINE} ${TV_SHIPS_COPY} ${TV_REFUND_COPY} ` : ''}{TV_FOUNDING_RULES}
        </p>
      </div>

      {!checkoutOpen ? (
        <p className="mx-auto mt-6 max-w-2xl rounded-2xl bg-neuro-orange/15 px-5 py-4 text-center text-sm font-bold text-neuro-navy" role="status" data-tv-checkout-message>{TV_CHECKOUT_CLOSED_MESSAGE}</p>
      ) : null}

      <div className="mt-8 flex flex-col items-center gap-4">
        <div className="flex flex-col items-center gap-3 md:flex-row">
          <div className="flex rounded-full bg-white p-1 shadow-sm ring-2 ring-neuro-orange/60" role="group" aria-label="Membership">
            {(['member', 'nonmember'] as const).map((option) => (
              <button key={option} type="button" aria-pressed={audience === option} data-tv-audience={option} onClick={() => pickAudience(option)} className={toggleClass(audience === option)}>
                {AUDIENCE_LABEL[option]}
              </button>
            ))}
          </div>
          {ANNUAL_BILLING_OPEN ? (
            <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-neuro-navy/10" role="group" aria-label="Billing period">
              {(['monthly', 'annual'] as const).map((option) => (
                <button key={option} type="button" aria-pressed={billing === option} data-tv-billing={option} onClick={() => setBilling(option)} className={toggleClass(billing === option)}>
                  {BILLING_LABEL[option]}
                  {option === 'annual' ? <span className="ml-2 text-xs font-bold text-neuro-orange">2 months free</span> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="max-w-2xl text-center text-sm" data-tv-member-note>
          {memberPrices && verifiedMember ? (
            <p className="font-bold text-neuro-navy">Signed in as a member. Member prices are applied.</p>
          ) : null}
          {needsMemberEmail ? (
            <div className="space-y-2 rounded-2xl bg-white px-4 py-3 ring-1 ring-neuro-orange/30">
              <p className="text-neuro-navy">
                Showing member prices. We confirm your membership at checkout:{' '}
                {signedIn ? (
                  <>this account does not have an active membership. <Link href={SIGN_IN_HREF} className="font-bold text-neuro-orange-ink underline">Sign in with your member account</Link>, or use the email on your membership.</>
                ) : (
                  <><Link href={SIGN_IN_HREF} className="font-bold text-neuro-orange-ink underline">sign in</Link>, or use the email on your membership.</>
                )}
              </p>
              <label className="mx-auto flex max-w-sm flex-col gap-1 text-left font-bold text-neuro-navy">
                Membership email
                <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@practice.com" className="min-h-11 rounded-xl border border-neuro-navy/20 px-3 text-sm font-normal" />
              </label>
            </div>
          ) : null}
          {!memberPrices ? (
            <p className="text-gray-700">
              NeuroChiro members pay less: Basic {dollars(TV_PRICES[billing][foundingNow ? 'founding' : 'member'].branded)}{period}, Custom {dollars(TV_PRICES[billing][foundingNow ? 'founding' : 'member'].custom)}{period}.{' '}
              <button type="button" onClick={() => pickAudience('member')} className="font-bold text-neuro-orange-ink underline">See member prices</button>
              {' '}or <Link href="/pro?source=tv" className="font-bold text-neuro-orange-ink underline">see membership</Link>.
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-neuro-navy/10">
          <span id="tv-screens-label" className="text-sm font-bold text-neuro-navy">TVs in your office</span>
          <button type="button" aria-label="One fewer TV" onClick={() => setScreens((n) => Math.max(1, n - 1))} className="flex h-11 w-11 items-center justify-center rounded-full bg-neuro-cream text-neuro-navy disabled:opacity-40" disabled={screens <= 1}>
            <Minus className="h-4 w-4" />
          </button>
          <output aria-labelledby="tv-screens-label" className="w-6 text-center text-lg font-black text-neuro-navy">{screens}</output>
          <button type="button" aria-label="One more TV" onClick={() => setScreens((n) => Math.min(TV_MAX_SCREENS, n + 1))} className="flex h-11 w-11 items-center justify-center rounded-full bg-neuro-cream text-neuro-navy disabled:opacity-40" disabled={screens >= TV_MAX_SCREENS}>
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <p className="text-center text-sm text-gray-600">
          Extra TVs in the same office are {dollars(extraRate)}{period} each, with their own player box. Each extra TV has an additional {dollars(TV_PRICES.extraScreenSetup)} one-time setup fee.
          {billing === 'annual' ? ' Pay once a year and get 2 months free.' : ' Switch to annual to get 2 months free.'}
        </p>
      </div>

      {error ? (
        <div role="alert" className="mx-auto mt-6 max-w-2xl rounded-2xl bg-red-50 px-4 py-3 text-center text-sm font-bold text-red-700" data-tv-error>
          <p>{error}</p>
          {memberBlocked ? (
            <p className="mt-2 font-normal text-neuro-navy">
              <Link href={SIGN_IN_HREF} className="font-bold text-neuro-orange-ink underline">Sign in to your NeuroChiro account</Link>
              {' '}and you will come right back here.
              {email ? <> Think this is a mistake? <button type="button" disabled={isPending} onClick={flagMiss} className="font-bold text-neuro-orange-ink underline">Let us know</button>.</> : null}
              {' '}Or switch to <button type="button" onClick={() => pickAudience('nonmember')} className="font-bold text-neuro-orange-ink underline">Not a member</button> pricing.
            </p>
          ) : null}
          {flagMsg ? <p className="mt-2 font-normal text-neuro-navy" role="status">{flagMsg}</p> : null}
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {(['branded', 'custom'] as const).map((tier) => {
          const quote = tvQuote({ tier, audience, screens, founding: foundingNow, billing })
          const base = quote.lines[0].unitDollars
          const featured = tier === 'custom'
          const muted = featured ? 'text-white/75' : 'text-gray-600'
          return (
            <section
              key={tier}
              aria-labelledby={`tv-tier-${tier}`}
              data-tv-tier={tier}
              className={`relative flex flex-col rounded-3xl p-6 shadow-sm md:p-8 ${featured ? 'bg-neuro-navy text-white ring-2 ring-neuro-orange' : 'bg-white text-neuro-navy ring-1 ring-neuro-navy/10'}`}
            >
              {featured ? <span className="absolute -top-3 left-6 rounded-full bg-neuro-orange px-3 py-1 text-xs font-bold text-white">Most personal</span> : null}
              <h3 id={`tv-tier-${tier}`} className={`text-2xl font-black ${featured ? 'text-white' : 'text-neuro-navy'}`}>{TIER_LABEL[tier]}</h3>
              <p className={`mt-1 text-sm ${muted}`}>
                {tier === 'branded' ? 'The NeuroChiro loop with your practice name and QR code.' : 'Your own branded loop: your logo, socials, reviews, hours and offer.'}
              </p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-5xl font-black" data-tv-price>{dollars(base)}</span>
                <span className={`text-sm font-bold ${muted}`}>{period}</span>
              </p>
              <p className={`mt-1 text-sm ${muted}`}>
                {tvCardPriceLine({ tier, audience, founding: foundingNow, billing })}
                {` Plus a ${dollars(TV_PRICES.oneTime[tier][audience])} one-time ${tier === 'branded' ? 'setup fee' : 'build fee'}.`}
                {screens > 1 ? ` Each extra TV has an additional ${dollars(TV_PRICES.extraScreenSetup)} one-time setup fee.` : ''}
              </p>
              {ANNUAL_BILLING_OPEN ? (
                <div className={`mt-4 rounded-2xl p-3 text-sm ${featured ? 'bg-white/10' : 'bg-neuro-cream'}`} data-tv-annual-option>
                  <p className="font-bold" data-tv-both-prices>
                    {dollars(TV_PRICES.monthly[rateName][tier])}/mo or {dollars(TV_PRICES.annual[rateName][tier])}/yr
                    <span className="ml-2 text-xs font-bold text-neuro-orange">2 months free on annual</span>
                  </p>
                  <p className={`mt-1 ${muted}`} data-tv-pay-annually-line>
                    {annualPayLine({ tier, audience, founding: foundingNow })}. One checkout, setup included.
                  </p>
                  {billing === 'monthly' ? (
                    <button type="button" onClick={() => setBilling('annual')} data-tv-pay-annually className="mt-2 min-h-11 rounded-xl border border-current/30 px-4 text-sm font-bold underline">
                      Pay annually and save 2 months
                    </button>
                  ) : (
                    <button type="button" onClick={() => setBilling('monthly')} className="mt-2 min-h-11 rounded-xl border border-current/30 px-4 text-sm font-bold underline">
                      Pay monthly instead
                    </button>
                  )}
                </div>
              ) : null}

              <ul className="mt-6 space-y-3 text-sm">
                {FEATURES[tier].map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check className={`mt-0.5 h-4 w-4 flex-none ${featured ? 'text-neuro-orange' : 'text-neuro-orange-ink'}`} aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className={`mt-6 rounded-2xl p-4 text-sm ${featured ? 'bg-white/10' : 'bg-neuro-cream'}`} data-tv-total>
                <p className="font-bold">Your total for {screens} TV{screens === 1 ? '' : 's'}</p>
                <ul className="mt-2 space-y-1">
                  {quote.lines.map((line) => (
                    <li key={line.key} className="flex justify-between gap-3">
                      <span>{line.label}{line.quantity > 1 ? ` x ${line.quantity}` : ''}</span>
                      <span className="font-bold">{dollars(line.unitDollars * line.quantity)}{line.recurring ? period : ''}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-current/10 pt-2 font-black">
                  <span>Due today</span>
                  <span data-tv-due-today>{dollars(quote.dueTodayDollars)}</span>
                </p>
                <p className={`mt-1 text-xs ${featured ? 'text-white/70' : 'text-gray-600'}`}>
                  {prepay
                    ? `Covers ${billing === 'annual' ? 'your first year, Jan 1, 2027 to Jan 1, 2028' : 'your first month, January 2027'}, plus the one-time ${tier === 'branded' ? 'setup' : 'build'} fee${screens > 1 ? ` and the extra TV setup fee` : ''}. ${nextChargeLine(quote.recurringDollars, billing)} Nothing is charged for December.`
                    : `First ${billing === 'annual' ? 'year' : 'month'} plus the one-time ${tier === 'branded' ? 'setup' : 'build'} fee (${ONE_TIME_LABEL[tier].toLowerCase()})${screens > 1 ? ` and the extra TV setup fee` : ''}. ${nextChargeLine(quote.recurringDollars, billing)} Cancel any time.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => checkout(tier)}
                disabled={isPending || !checkoutOpen}
                data-tv-reserve
                data-tv-checkout-button={tier}
                className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-base font-bold disabled:cursor-not-allowed disabled:opacity-60 ${featured ? 'bg-neuro-orange text-white hover:bg-neuro-orange-ink' : 'bg-neuro-navy text-white hover:bg-neuro-navy-light'}`}
              >
                {checkoutOpen
                  ? pendingTier === tier
                    ? 'Opening checkout...'
                    : prepay
                      ? foundingNow ? 'Reserve my founding spot' : 'Reserve my spot'
                      : `Start ${TIER_LABEL[tier]}`
                  : TV_CHECKOUT_CLOSED_MESSAGE}
              </button>
              {prepay ? <p className={`mt-2 text-center text-xs ${muted}`}>Plan starts {TV_PLAN_START_LABEL}. {TV_REFUND_COPY}</p> : null}
            </section>
          )
        })}
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-2 text-center text-sm text-gray-700" data-tv-cancel>
        {prepay ? <p><span className="font-bold text-neuro-navy">Before {TV_PLAN_START_LABEL}:</span> Cancel from your billing page for a full refund of everything you paid, including the one-time fee.</p> : null}
        <p><span className="font-bold text-neuro-navy">Monthly:</span> Cancel any time. There is no long-term commitment.</p>
        <p><span className="font-bold text-neuro-navy">Annual:</span> Cancel any time and your plan will not renew. The TV stays on through the year you already paid for.</p>
        <p>After you sign up, you can cancel yourself from the billing link in your welcome email (/tv/manage), or from the NeuroChiro TV page in the member portal if you are a member. {prepay ? `After ${TV_PLAN_START_LABEL}, the one-time setup or build fee is not refunded.` : 'The one-time setup or build fee is not refunded.'}</p>
      </div>

      {!memberPrices ? <p className="mx-auto mt-6 max-w-2xl text-center text-sm font-bold text-neuro-navy" data-tv-switch>{TV_SWITCH_COPY}</p> : null}
      {memberPrices && foundingNow ? (
        <p className="mt-6 text-center text-sm text-neuro-navy" role="status">The member founding price is for the first {founding.cap} offices. The offer closes at {founding.cap} offices or {TV_FOUNDING_CLOSES_LABEL}.</p>
      ) : null}

      <div className="mt-8 text-center text-sm text-gray-600" data-tv-updates>
        {!waitOpen ? (
          <button type="button" onClick={() => setWaitOpen(true)} className="font-bold text-neuro-orange-ink underline">Not ready yet? Get updates</button>
        ) : (
          <form
            className="mx-auto flex max-w-md flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault()
              joinWaitlist()
            }}
          >
            <label htmlFor="tv-updates-email" className="sr-only">Email</label>
            <input id="tv-updates-email" type="email" required autoComplete="email" value={waitEmail} onChange={(e) => setWaitEmail(e.target.value)} placeholder="you@practice.com" className="min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-sm" />
            <button type="submit" disabled={isPending} className="min-h-11 rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white disabled:opacity-60">Send me updates</button>
          </form>
        )}
        {waitMsg ? <p role="status" className="mt-2 font-bold text-neuro-navy">{waitMsg}</p> : null}
      </div>
    </div>
  )
}
