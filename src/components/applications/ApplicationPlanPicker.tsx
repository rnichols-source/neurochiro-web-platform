'use client'

import type { BillingCycle, DoctorPlanId, PublicTierOffer } from '@/lib/membership-levels'

function offerOpen(offer: PublicTierOffer, cycle: BillingCycle): boolean {
  return cycle === 'annual' ? offer.annualAvailable : offer.monthlyAvailable
}

export function ApplicationPlanPicker({
  offers,
  tier,
  cycle,
  extraOffice,
  onTier,
  onCycle,
}: {
  offers: PublicTierOffer[]
  tier: DoctorPlanId
  cycle: BillingCycle
  extraOffice?: string
  onTier: (tier: DoctorPlanId) => void
  onCycle: (cycle: BillingCycle) => void
}) {
  const selected = offers.find((offer) => offer.tier === tier) || offers[0]
  return (
    <div data-testid="plan-picker" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-neuro-navy">Choose your level</h2>
          <p className="text-sm text-neuro-navy/70">You can change this before you pay. You are charged only if you are approved.</p>
        </div>
        <div className="inline-flex rounded-full border border-black/10 bg-white p-1" role="group" aria-label="Billing interval">
          {(['monthly', 'annual'] as const).map((choice) => (
            <button
              key={choice}
              type="button"
              aria-pressed={cycle === choice}
              onClick={() => onCycle(choice)}
              className={`min-h-11 rounded-full px-4 text-sm font-bold ${cycle === choice ? 'bg-neuro-navy text-white' : 'text-neuro-navy'}`}
            >
              {choice === 'monthly' ? 'Monthly' : 'Annual'}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Membership level">
        {offers.map((offer) => {
          const open = offerOpen(offer, cycle)
          const active = offer.tier === tier
          const price = cycle === 'annual' ? offer.annualLabel : offer.monthlyLabel
          return (
            <button
              key={offer.tier}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={!open}
              data-testid={`plan-card-${offer.tier}`}
              onClick={() => onTier(offer.tier)}
              className={`flex h-full flex-col rounded-2xl border p-4 text-left ${active ? 'border-neuro-orange bg-white ring-2 ring-neuro-orange' : 'border-black/10 bg-white'} disabled:opacity-60`}
            >
              <span className="text-xs font-bold uppercase tracking-wide text-neuro-orange">{offer.eyebrow}</span>
              <span className="mt-1 text-lg font-bold text-neuro-navy">{offer.name}</span>
              <span className="mt-1 text-base font-bold text-neuro-navy" data-testid={active ? 'application-price' : undefined}>{price}</span>
              <span className="mt-1 text-sm text-neuro-navy/80">{offer.summary}</span>
              <ul className="mt-3 space-y-1 text-sm text-neuro-navy">
                {offer.highlights.map((line) => <li key={line}>{line}</li>)}
              </ul>
              {open ? null : <span className="mt-3 text-sm font-bold text-neuro-navy/70">Not open yet</span>}
              {selected && active ? <span className="mt-3 text-sm font-bold text-neuro-orange">Selected</span> : null}
            </button>
          )
        })}
      </div>
      {extraOffice ? <p className="text-sm text-neuro-navy/70">{extraOffice}</p> : null}
    </div>
  )
}
