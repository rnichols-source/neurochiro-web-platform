'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Check, Minus, Plus } from 'lucide-react'
import { dollars, TV_MAX_SCREENS, TV_PRICES, tvQuote, type TvAudience, type TvBilling, type TvTier } from '@/lib/tv/plans'
import { guaranteeCopy, trialDays, type GuaranteeMode } from '@/lib/tv/page-config'
import { checkTvMemberEmail, startTvCheckout } from './actions'

const FEATURES: Record<TvTier, string[]> = {
  branded: [
    'A new patient education episode every day',
    'Your practice name on screen',
    'QR codes for your office, with scan counts',
    'Player box set up for you',
    'Updates itself, nothing to download',
  ],
  custom: [
    'Everything in Branded',
    'Built around your logo, colors and photos',
    'Your services and your current office offer',
    'Your own spotlight slide every month',
    'One round of changes each month (send by the 20th)',
  ],
}

export function TvPricing({ initialAudience, signedIn, guarantee = 'off' }: { initialAudience: TvAudience; signedIn: boolean; guarantee?: GuaranteeMode }) {
  const trial = trialDays(guarantee)
  const promise = guaranteeCopy(guarantee)
  const [billing, setBilling] = useState<TvBilling>('annual')
  const [screens, setScreens] = useState(1)
  const [audience, setAudience] = useState<TvAudience>(initialAudience)
  const [email, setEmail] = useState('')
  const [checkMsg, setCheckMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingTier, setPendingTier] = useState<TvTier | null>(null)
  const [isPending, startTransition] = useTransition()

  const memberPrices = audience === 'member'

  function checkout(tier: TvTier) {
    setError(null)
    setPendingTier(tier)
    startTransition(async () => {
      const result = await startTvCheckout({ tier, billing, screens, email: memberPrices && !signedIn ? email : undefined })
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
      <div className="flex flex-col items-center gap-4">
        <div role="radiogroup" aria-label="Billing" className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-neuro-navy/10">
          {(['monthly', 'annual'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={billing === value}
              onClick={() => setBilling(value)}
              className={`min-h-11 rounded-full px-5 text-sm font-bold transition ${billing === value ? 'bg-neuro-navy text-white' : 'text-neuro-navy hover:bg-neuro-cream'}`}
            >
              {value === 'monthly' ? 'Monthly' : 'Annual'}
              {value === 'annual' ? <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${billing === value ? 'bg-neuro-orange text-white' : 'bg-neuro-orange/10 text-neuro-orange-ink'}`}>Box free</span> : null}
            </button>
          ))}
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
          Extra TVs in the same office are {dollars(TV_PRICES.extraScreen.monthly)}/mo or {dollars(TV_PRICES.extraScreen.annual)}/yr each.
          {billing === 'monthly' ? ` Monthly plans include a one-time ${dollars(TV_PRICES.hardware)} player box fee per TV.` : ' Player boxes are free on annual plans.'}
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {(['branded', 'custom'] as const).map((tier) => {
          const quote = tvQuote({ tier, billing, audience, screens })
          const other = tvQuote({ tier, billing, audience: 'nonmember', screens })
          const base = TV_PRICES.plan[audience][tier][billing]
          const featured = tier === 'custom'
          return (
            <section
              key={tier}
              aria-labelledby={`tv-tier-${tier}`}
              className={`relative flex flex-col rounded-3xl p-6 shadow-sm md:p-8 ${featured ? 'bg-neuro-navy text-white ring-2 ring-neuro-orange' : 'bg-white text-neuro-navy ring-1 ring-neuro-navy/10'}`}
            >
              {featured ? <span className="absolute -top-3 left-6 rounded-full bg-neuro-orange px-3 py-1 text-xs font-bold text-white">Most personal</span> : null}
              <h3 id={`tv-tier-${tier}`} className={`text-2xl font-black ${featured ? 'text-white' : 'text-neuro-navy'}`}>{tier === 'branded' ? 'Branded' : 'Custom'}</h3>
              <p className={`mt-1 text-sm ${featured ? 'text-white/75' : 'text-gray-600'}`}>
                {tier === 'branded' ? 'NeuroChiro content with your practice name.' : 'Your brand, your services, your offer.'}
              </p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-5xl font-black">{dollars(base)}</span>
                <span className={`text-sm font-bold ${featured ? 'text-white/75' : 'text-gray-600'}`}>/{billing === 'monthly' ? 'mo' : 'yr'}</span>
              </p>
              <p className={`mt-1 text-sm ${featured ? 'text-white/75' : 'text-gray-600'}`}>
                {memberPrices ? `Member price. Non-members pay ${dollars(TV_PRICES.plan.nonmember[tier][billing])}.` : `Members pay ${dollars(TV_PRICES.plan.member[tier][billing])}.`}
                {tier === 'custom' ? ` Plus ${dollars(TV_PRICES.setup[audience])} one-time setup.` : ''}
              </p>

              <ul className="mt-6 space-y-3 text-sm">
                {FEATURES[tier].map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check className={`mt-0.5 h-4 w-4 flex-none ${featured ? 'text-neuro-orange' : 'text-neuro-orange-ink'}`} aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className={`mt-6 rounded-2xl p-4 text-sm ${featured ? 'bg-white/10' : 'bg-neuro-cream'}`}>
                <p className="font-bold">Your total for {screens} TV{screens === 1 ? '' : 's'}</p>
                <ul className="mt-2 space-y-1">
                  {quote.lines.map((line) => (
                    <li key={line.key} className="flex justify-between gap-3">
                      <span>{line.label}{line.quantity > 1 ? ` x ${line.quantity}` : ''}</span>
                      <span className="font-bold">{dollars(line.unitDollars * line.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-current/10 pt-2 font-black">
                  <span>Due today</span>
                  <span>{dollars(trial > 0 ? quote.oneTimeDollars : quote.dueTodayDollars)}</span>
                </p>
                <p className={`mt-1 text-xs ${featured ? 'text-white/70' : 'text-gray-600'}`}>
                  {trial > 0 ? `After your ${trial} free days: ` : 'Then '}{dollars(quote.recurringDollars)}/{billing === 'monthly' ? 'mo' : 'yr'}.
                  {billing === 'annual' && quote.annualSavingsDollars > 0 ? ` You save ${dollars(quote.annualSavingsDollars)} vs monthly.` : ''}
                  {memberPrices && other.recurringDollars > quote.recurringDollars ? ` Members save ${dollars(other.recurringDollars - quote.recurringDollars)}/${billing === 'monthly' ? 'mo' : 'yr'}.` : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => checkout(tier)}
                disabled={isPending}
                className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-base font-bold disabled:opacity-60 ${featured ? 'bg-neuro-orange text-white hover:bg-neuro-orange-ink' : 'bg-neuro-navy text-white hover:bg-neuro-navy-light'}`}
              >
                {pendingTier === tier ? 'Opening checkout...' : `Start ${tier === 'branded' ? 'Branded' : 'Custom'}`}
              </button>
              {promise ? <p className={`mt-2 text-center text-xs ${featured ? 'text-white/70' : 'text-gray-600'}`}>{promise.short}</p> : null}
            </section>
          )
        })}
      </div>

      {error ? <p role="alert" className="mt-4 text-center text-sm font-bold text-red-700">{error}</p> : null}

      {!memberPrices ? (
        <div className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-neuro-orange/30 md:flex md:items-center md:justify-between md:gap-8">
          <div>
            <p className="text-lg font-black text-neuro-navy">Members save up to {dollars(TV_PRICES.plan.nonmember.custom.annual - TV_PRICES.plan.member.custom.annual)} a year</p>
            <p className="mt-1 text-sm text-gray-600">
              NeuroChiro members get Branded for {dollars(TV_PRICES.plan.member.branded.monthly)}/mo and Custom for {dollars(TV_PRICES.plan.member.custom.monthly)}/mo, plus a directory listing, patient leads and more.{' '}
              <Link href="/pro?source=tv" className="font-bold text-neuro-orange-ink underline">See membership</Link>
              {!signedIn ? <> or <Link href="/login?next=/tv%23pricing" className="font-bold text-neuro-orange-ink underline">sign in</Link>.</> : '.'}
            </p>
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
          {checkMsg || 'You are seeing member prices.'}
        </p>
      )}
    </div>
  )
}
