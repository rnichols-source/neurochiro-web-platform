'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Check, Minus, Plus } from 'lucide-react'
import { dollars, ONE_TIME_LABEL, TIER_LABEL, TV_MAX_SCREENS, TV_PRICES, tvQuote, type TvAudience, type TvTier } from '@/lib/tv/plans'
import { foundingCounterCopy, TV_FOUNDING_CLOSES_LABEL, TV_FOUNDING_RULES, TV_LAUNCH_LABEL, TV_SWITCH_COPY, type FoundingState } from '@/lib/tv/founding'
import { checkTvMemberEmail, startTvCheckout } from './actions'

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

export function TvPricing({ initialAudience, signedIn, founding }: { initialAudience: TvAudience; signedIn: boolean; founding: FoundingState }) {
  const [screens, setScreens] = useState(1)
  const [audience, setAudience] = useState<TvAudience>(initialAudience)
  const [email, setEmail] = useState('')
  const [checkMsg, setCheckMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingTier, setPendingTier] = useState<TvTier | null>(null)
  const [isPending, startTransition] = useTransition()

  const memberPrices = audience === 'member'
  const foundingNow = memberPrices && founding.open

  function checkout(tier: TvTier) {
    setError(null)
    setPendingTier(tier)
    startTransition(async () => {
      const result = await startTvCheckout({ tier, screens, email: memberPrices && !signedIn ? email : undefined })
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
    startTransition(async () => {
      const { member } = await checkTvMemberEmail(email)
      if (member) {
        setAudience('member')
        setCheckMsg('Member pricing applied. Use this same email at checkout.')
      } else {
        setCheckMsg('We could not match that email to an active membership. Sign in, or join below to get member pricing.')
      }
    })
  }

  return (
    <div>
      <div className="mx-auto max-w-3xl rounded-3xl bg-neuro-navy p-6 text-center text-white ring-2 ring-neuro-orange" data-tv-founding={founding.reason}>
        <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">Founding offer</p>
        <p className="mt-2 text-3xl font-black text-white md:text-4xl" data-tv-founding-counter>{foundingCounterCopy(founding)}</p>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-white/75">
          NeuroChiro TV launches {TV_LAUNCH_LABEL}. {TV_FOUNDING_RULES}
        </p>
      </div>

      <div className="mt-8 flex flex-col items-center gap-4">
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
          Extra TVs in the same office are {dollars(TV_PRICES.extraScreenMonthly)}/mo each, with their own player box. The one-time fee is charged once per office. Plans bill monthly.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {(['branded', 'custom'] as const).map((tier) => {
          const quote = tvQuote({ tier, audience, screens, founding: foundingNow })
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
                <span className={`text-sm font-bold ${muted}`}>/mo</span>
              </p>
              <p className={`mt-1 text-sm ${muted}`}>
                {foundingNow
                  ? `Founding member price, locked in while your plan stays active. Regular member price is ${dollars(TV_PRICES.monthly.member[tier])}.`
                  : memberPrices
                    ? `Member price. Non-members pay ${dollars(TV_PRICES.monthly.nonmember[tier])}.`
                    : `Non-member price. Members pay ${dollars(TV_PRICES.monthly.member[tier])}${founding.open ? `, or ${dollars(TV_PRICES.monthly.founding[tier])} as a founding member` : ''}.`}
                {` Plus a ${dollars(TV_PRICES.oneTime[tier][audience])} one-time ${tier === 'branded' ? 'setup fee' : 'build fee'}.`}
              </p>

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
                      <span className="font-bold">{dollars(line.unitDollars * line.quantity)}{line.recurring ? '/mo' : ''}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-current/10 pt-2 font-black">
                  <span>Due today</span>
                  <span data-tv-due-today>{dollars(quote.dueTodayDollars)}</span>
                </p>
                <p className={`mt-1 text-xs ${featured ? 'text-white/70' : 'text-gray-600'}`}>
                  First month plus the one-time {tier === 'branded' ? 'setup' : 'build'} fee ({ONE_TIME_LABEL[tier].toLowerCase()}). Then {dollars(quote.recurringDollars)}/mo. Cancel any time.
                </p>
              </div>

              <button
                type="button"
                onClick={() => checkout(tier)}
                disabled={isPending}
                className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-base font-bold disabled:opacity-60 ${featured ? 'bg-neuro-orange text-white hover:bg-neuro-orange-ink' : 'bg-neuro-navy text-white hover:bg-neuro-navy-light'}`}
              >
                {pendingTier === tier ? 'Opening checkout...' : `Start ${TIER_LABEL[tier]}`}
              </button>
            </section>
          )
        })}
      </div>

      {error ? <p role="alert" className="mt-4 text-center text-sm font-bold text-red-700">{error}</p> : null}

      {!memberPrices ? (
        <div className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-neuro-orange/30 md:flex md:items-center md:justify-between md:gap-8">
          <div>
            <p className="text-lg font-black text-neuro-navy">Members pay less{founding.open ? `, and founding members pay the least` : ''}</p>
            <p className="mt-1 text-sm text-gray-600">
              NeuroChiro members get Basic for {dollars(founding.open ? TV_PRICES.monthly.founding.branded : TV_PRICES.monthly.member.branded)}/mo and Custom for {dollars(founding.open ? TV_PRICES.monthly.founding.custom : TV_PRICES.monthly.member.custom)}/mo, plus a directory listing, patient leads and more.{' '}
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
            </form>
          ) : null}
        </div>
      ) : (
        <p className="mt-6 text-center text-sm font-bold text-neuro-navy" role="status">
          {checkMsg || (foundingNow ? `You are seeing founding member prices. The offer closes at ${founding.cap} offices or ${TV_FOUNDING_CLOSES_LABEL}.` : 'You are seeing member prices.')}
        </p>
      )}
    </div>
  )
}
