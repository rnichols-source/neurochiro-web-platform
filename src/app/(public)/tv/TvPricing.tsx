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
  TV_MAX_SCREENS,
  TV_PRICES,
  tvQuote,
  type TvAudience,
  type TvBilling,
  type TvTier,
} from '@/lib/tv/plans'
import { foundingCounterCopy, TV_FOUNDING_CLOSES_LABEL, TV_FOUNDING_RULES, TV_LAUNCH_LABEL, TV_SWITCH_COPY, type FoundingState } from '@/lib/tv/founding'
import { TV_CHECKOUT_CLOSED_MESSAGE } from '@/lib/tv/checkout-window'
import { TV_CONTACT_EMAIL, TV_CONTACT_MAILTO } from '@/lib/tv/contact'
import { checkTvMemberEmail, flagTvMemberCheck, joinTvWaitlist, startTvCheckout } from './actions'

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
}: {
  initialAudience: TvAudience
  signedIn: boolean
  founding: FoundingState
  checkoutOpen: boolean
}) {
  const [screens, setScreens] = useState(1)
  const [billing, setBilling] = useState<TvBilling>(DEFAULT_TV_BILLING)
  const [audience, setAudience] = useState<TvAudience>(initialAudience)
  const [email, setEmail] = useState('')
  const [checkMsg, setCheckMsg] = useState<string | null>(null)
  const [checkFailed, setCheckFailed] = useState(false)
  const [flagName, setFlagName] = useState('')
  const [flagNote, setFlagNote] = useState('')
  const [flagMsg, setFlagMsg] = useState<string | null>(null)
  const [waitName, setWaitName] = useState('')
  const [waitPractice, setWaitPractice] = useState('')
  const [waitEmail, setWaitEmail] = useState('')
  const [waitTier, setWaitTier] = useState<TvTier | ''>('')
  const [waitMsg, setWaitMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingTier, setPendingTier] = useState<TvTier | null>(null)
  const [isPending, startTransition] = useTransition()

  const memberPrices = audience === 'member'
  const foundingNow = founding.open
  const rateName = foundingNow ? (memberPrices ? 'founding' : 'nonmemberFounding') : memberPrices ? 'member' : 'nonmember'
  const period = PERIOD_LABEL[billing]
  const extraRate = billing === 'annual' ? TV_PRICES.extraScreenAnnual : TV_PRICES.extraScreenMonthly

  function checkout(tier: TvTier) {
    if (!checkoutOpen) {
      setError(TV_CHECKOUT_CLOSED_MESSAGE)
      return
    }
    setError(null)
    setPendingTier(tier)
    startTransition(async () => {
      const result = await startTvCheckout({ tier, screens, billing, email: memberPrices && !signedIn ? email : undefined })
      if ('url' in result) {
        window.location.href = result.url
        return
      }
      setError(result.error)
      setPendingTier(null)
    })
  }

  function checkMember() {
    setCheckMsg(null)
    setCheckFailed(false)
    setFlagMsg(null)
    startTransition(async () => {
      const { member } = await checkTvMemberEmail(email)
      if (member) {
        setAudience('member')
        setCheckFailed(false)
        setCheckMsg('Member pricing applied. Use this same email at checkout.')
      } else {
        setCheckFailed(true)
        setCheckMsg('We could not match that email to an active membership. Are you a member but this is not working? Try the email on your NeuroChiro account, log in, or let us know.')
      }
    })
  }

  function flagMiss() {
    setFlagMsg(null)
    startTransition(async () => {
      const result = await flagTvMemberCheck({ email, name: flagName, note: flagNote })
      if ('ok' in result) setFlagMsg(`Thanks. We will look into it and write you back from ${TV_CONTACT_EMAIL}. You have not been charged.`)
      else setFlagMsg(result.error)
    })
  }

  function joinWaitlist() {
    setWaitMsg(null)
    startTransition(async () => {
      const result = await joinTvWaitlist({ email: waitEmail, name: waitName, practice: waitPractice, tierInterest: waitTier || undefined })
      if ('ok' in result) setWaitMsg(result.already ? 'You are already on the list. We will email you when checkout opens on January 1, 2027.' : 'You are on the list. We will email you when checkout opens on January 1, 2027.')
      else setWaitMsg(result.error)
    })
  }

  function compareLine(tier: TvTier): string {
    const other = billing === 'annual'
      ? `Monthly is ${dollars(TV_PRICES.monthly[rateName][tier])}.`
      : `Annual is ${dollars(TV_PRICES.annual[rateName][tier])} (2 months free).`
    if (foundingNow) {
      const regular = memberPrices ? 'member' : 'nonmember'
      return `Founding price (first ${founding.cap} offices), locked in while your plan stays active. ${other} Regular ${memberPrices ? 'member' : 'non-member'} price is ${dollars(TV_PRICES[billing][regular][tier])}${period}.`
    }
    if (memberPrices) {
      return `Member price. ${other} Non-members pay ${dollars(TV_PRICES[billing].nonmember[tier])}${period}.`
    }
    return `Non-member price. ${other} Members pay ${dollars(TV_PRICES[billing].member[tier])}${period}.`
  }

  return (
    <div data-tv-checkout={checkoutOpen ? 'open' : 'closed'}>
      <div className="mx-auto max-w-3xl rounded-3xl bg-neuro-navy p-6 text-center text-white ring-2 ring-neuro-orange" data-tv-founding={founding.reason}>
        <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">Founding offer</p>
        <p className="mt-2 text-3xl font-black text-white md:text-4xl" data-tv-founding-counter>{foundingCounterCopy(founding)}</p>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-white/75">
          NeuroChiro TV launches {TV_LAUNCH_LABEL}. {TV_FOUNDING_RULES}
        </p>
      </div>

      {!checkoutOpen ? (
        <div className="mx-auto mt-6 max-w-2xl rounded-2xl bg-neuro-orange/15 px-5 py-5 text-neuro-navy" data-tv-checkout-message>
          <p className="text-center text-sm font-bold" role="status">{TV_CHECKOUT_CLOSED_MESSAGE} You can look at the plans now. Checkout will open on launch day.</p>
          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              joinWaitlist()
            }}
          >
            <p className="text-center text-sm font-black">Get notified at launch</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-bold sm:col-span-2">
                Email
                <input type="email" required autoComplete="email" value={waitEmail} onChange={(e) => setWaitEmail(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-sm font-bold">
                Name <span className="font-normal text-gray-600">(optional)</span>
                <input type="text" value={waitName} onChange={(e) => setWaitName(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-sm font-bold">
                Practice <span className="font-normal text-gray-600">(optional)</span>
                <input type="text" value={waitPractice} onChange={(e) => setWaitPractice(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-sm font-bold sm:col-span-2">
                I am interested in <span className="font-normal text-gray-600">(optional)</span>
                <select value={waitTier} onChange={(e) => setWaitTier((e.target.value || '') as TvTier | '')} className="mt-1 min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-sm font-normal">
                  <option value="">Not sure yet</option>
                  <option value="branded">Basic</option>
                  <option value="custom">Custom</option>
                </select>
              </label>
            </div>
            <button type="submit" disabled={isPending} className="min-h-11 w-full rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white disabled:opacity-60">Notify me on January 1, 2027</button>
            {waitMsg ? <p role="status" className="text-center text-sm font-bold">{waitMsg}</p> : null}
          </form>
        </div>
      ) : null}

      <div className="mt-8 flex flex-col items-center gap-4">
        {ANNUAL_BILLING_OPEN ? (
          <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-neuro-navy/10" role="group" aria-label="Billing period">
            {(['monthly', 'annual'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={billing === option}
                data-tv-billing={option}
                onClick={() => setBilling(option)}
                className={`min-h-11 rounded-full px-5 text-sm font-bold ${billing === option ? 'bg-neuro-navy text-white' : 'text-neuro-navy'}`}
              >
                {BILLING_LABEL[option]}
                {option === 'annual' ? <span className="ml-2 text-xs font-bold text-neuro-orange">2 months free</span> : null}
              </button>
            ))}
          </div>
        ) : null}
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
          Extra TVs in the same office are {dollars(extraRate)}{period} each, with their own player box. The one-time fee is charged once per office.
          {billing === 'annual' ? ' Pay once a year and get 2 months free.' : ' Switch to annual to get 2 months free.'}
        </p>
      </div>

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
                {compareLine(tier)}
                {` Plus a ${dollars(TV_PRICES.oneTime[tier][audience])} one-time ${tier === 'branded' ? 'setup fee' : 'build fee'}.`}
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
                  First {billing === 'annual' ? 'year' : 'month'} plus the one-time {tier === 'branded' ? 'setup' : 'build'} fee ({ONE_TIME_LABEL[tier].toLowerCase()}). Then {dollars(quote.recurringDollars)}{period}. Cancel any time.
                </p>
              </div>

              <button
                type="button"
                onClick={() => checkout(tier)}
                disabled={isPending || !checkoutOpen}
                data-tv-checkout-button={tier}
                className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-base font-bold disabled:cursor-not-allowed disabled:opacity-60 ${featured ? 'bg-neuro-orange text-white hover:bg-neuro-orange-ink' : 'bg-neuro-navy text-white hover:bg-neuro-navy-light'}`}
              >
                {checkoutOpen
                  ? pendingTier === tier
                    ? 'Opening checkout...'
                    : `Start ${TIER_LABEL[tier]}`
                  : TV_CHECKOUT_CLOSED_MESSAGE}
              </button>
            </section>
          )
        })}
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-2 text-center text-sm text-gray-700" data-tv-cancel>
        <p><span className="font-bold text-neuro-navy">Monthly:</span> Cancel any time. There is no long-term commitment.</p>
        <p><span className="font-bold text-neuro-navy">Annual:</span> Cancel any time and your plan will not renew. The TV stays on through the year you already paid for.</p>
        <p>After you sign up, you can cancel yourself from the billing link in your welcome email (/tv/manage), or from the NeuroChiro TV page in the member portal if you are a member. The one-time setup or build fee is not refunded.</p>
      </div>

      {error ? <p role="alert" className="mt-4 text-center text-sm font-bold text-red-700">{error}</p> : null}

      {!memberPrices ? (
        <div className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-neuro-orange/30 md:flex md:items-center md:justify-between md:gap-8">
          <div>
            <p className="text-lg font-black text-neuro-navy">Members pay less{founding.open ? `, and the first ${founding.cap} offices lock in a founding price` : ''}</p>
            <p className="mt-1 text-sm text-gray-600">
              NeuroChiro members get Basic for {dollars(founding.open ? TV_PRICES[billing].founding.branded : TV_PRICES[billing].member.branded)}{period} and Custom for {dollars(founding.open ? TV_PRICES[billing].founding.custom : TV_PRICES[billing].member.custom)}{period}, plus a directory listing, patient leads and more.{' '}
              <Link href="/pro?source=tv" className="font-bold text-neuro-orange-ink underline">See membership</Link>
              {!signedIn ? <> or <Link href="/login?next=/tv%23pricing" className="font-bold text-neuro-orange-ink underline">sign in</Link>.</> : '.'}
            </p>
            <p className="mt-2 text-sm font-bold text-neuro-navy" data-tv-switch>{TV_SWITCH_COPY}</p>
          </div>
          {!signedIn ? (
            <form
              className="mt-4 flex flex-col gap-2 md:mt-0 md:min-w-80"
              onSubmit={(event) => {
                event.preventDefault()
                checkMember()
              }}
            >
              <label htmlFor="tv-member-email" className="text-sm font-bold text-neuro-navy">Already a member? Enter your member email</label>
              <div className="flex gap-2">
                <input
                  id="tv-member-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-neuro-navy/20 px-3 text-sm text-neuro-navy"
                  placeholder="you@practice.com"
                />
                <button type="submit" disabled={isPending} className="min-h-11 rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white disabled:opacity-60">Check</button>
              </div>
              {checkMsg ? <p role="status" className="text-xs text-gray-600">{checkMsg}</p> : null}
              {checkFailed ? (
                <div className="mt-2 space-y-2 rounded-xl bg-neuro-cream p-3 text-xs text-gray-700">
                  <p>
                    <Link href="/login?next=/tv%23pricing" className="font-bold text-neuro-orange-ink underline">Log in</Link>
                    {' '}and come back to this page, or{' '}
                    <a href={TV_CONTACT_MAILTO} className="font-bold text-neuro-orange-ink underline">email {TV_CONTACT_EMAIL}</a>.
                  </p>
                  <label className="block font-bold text-neuro-navy">
                    Your name <span className="font-normal">(optional)</span>
                    <input type="text" value={flagName} onChange={(e) => setFlagName(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-sm font-normal" />
                  </label>
                  <label className="block font-bold text-neuro-navy">
                    A short note <span className="font-normal">(optional)</span>
                    <input type="text" value={flagNote} onChange={(e) => setFlagNote(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-sm font-normal" placeholder="This is the email on my account" />
                  </label>
                  <button type="button" disabled={isPending} onClick={flagMiss} className="min-h-11 rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white disabled:opacity-60">Let us know</button>
                  {flagMsg ? <p role="status">{flagMsg}</p> : null}
                </div>
              ) : null}
            </form>
          ) : null}
        </div>
      ) : (
        <p className="mt-6 text-center text-sm font-bold text-neuro-navy" role="status">
          {checkMsg || (foundingNow ? `You are seeing the member founding price. It is for the first ${founding.cap} offices, and the offer closes at ${founding.cap} offices or ${TV_FOUNDING_CLOSES_LABEL}.` : 'You are seeing member prices.')}
        </p>
      )}
    </div>
  )
}
