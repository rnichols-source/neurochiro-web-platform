'use client'

import { useState, type FormEvent } from 'react'
import { AgreementSigner, type SignerState } from '@/components/membership-agreement/AgreementSigner'
import { validateSignInput, type AgreementFields } from '@/lib/membership-agreement/sign-input'
import type { AgreementPlan } from '@/lib/membership-agreement/text'
import { signAndContinue } from './actions'

/** "about $400" for 398. */
function roundedSavings(amount: number): string {
  return `about $${(Math.round(amount / 100) * 100).toLocaleString('en-US')}`
}

export default function MembershipAgreementClient({
  initialPlan,
  source,
  initialFields,
  monthlyLabel,
  annualLabel,
  monthlyShort,
  annualShort,
  savings,
}: {
  initialPlan: AgreementPlan
  source: string
  initialFields: AgreementFields
  monthlyLabel: string
  annualLabel: string
  monthlyShort: string
  annualShort: string
  savings: number
}) {
  const [plan, setPlan] = useState<AgreementPlan>(initialPlan)
  const [signer, setSigner] = useState<SignerState>({ ...initialFields, signedName: '', agreed: false, esignConsent: false, initialRenewal: false, initialLikeness: false, initialLiability: false, signatureImage: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    const check = validateSignInput({ ...signer, plan })
    if (!check.ok) {
      setError(check.error)
      return
    }
    setLoading(true)
    const result = await signAndContinue({ plan, agreement: signer, source })
    if (result.url) {
      window.location.href = result.url
      return
    }
    setError(result.error || 'Something went wrong. Please try again.')
    setLoading(false)
  }

  return (
    <main className="min-h-dvh bg-neuro-cream">
      <form noValidate onSubmit={onSubmit} className="nc-flow-page mx-auto max-w-2xl space-y-5 px-4 pt-24 pb-40">
        <div>
          <p className="text-sm font-bold text-neuro-navy">NeuroChiro</p>
          <h1 className="mt-1 text-2xl font-bold text-neuro-navy">Join NeuroChiro</h1>
          <p className="mt-2 text-base text-neuro-navy/80">Pick your plan, sign the membership agreement, then pay on the next screen. Takes about two minutes.</p>
        </div>

        <fieldset>
          <legend className="text-base font-bold text-neuro-navy">Your plan</legend>
          <div className="mt-2 space-y-2">
            <label className="flex min-h-11 items-start gap-3 rounded-xl border border-black/10 bg-white px-3 py-3 text-base text-neuro-navy">
              <input type="radio" name="plan" className="mt-1" checked={plan === 'monthly'} onChange={() => setPlan('monthly')} />
              <span><span className="font-bold">Monthly: {monthlyShort}, 6-month commitment.</span> Then month to month.</span>
            </label>
            <label className="flex min-h-11 items-start gap-3 rounded-xl border border-black/10 bg-white px-3 py-3 text-base text-neuro-navy">
              <input type="radio" name="plan" className="mt-1" checked={plan === 'annual'} onChange={() => setPlan('annual')} />
              <span><span className="font-bold">Annual: {annualShort}, save {roundedSavings(savings)}.</span> 12 months paid up front.</span>
            </label>
          </div>
        </fieldset>

        <AgreementSigner value={signer} onChange={setSigner} plan={plan} priceLabel={plan === 'monthly' ? monthlyLabel : annualLabel} />

        <div className="nc-flow-cta fixed inset-x-0 bottom-0 z-30 !mb-0 border-t border-black/10 bg-[#F5F3EF]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          <div className="mx-auto flex max-w-2xl flex-col gap-2">
            {error ? <p role="alert" className="text-base font-bold text-red-700">{error}</p> : null}
            <button type="submit" disabled={loading} className="min-h-11 w-full rounded-xl bg-neuro-orange px-4 text-base font-bold text-white disabled:opacity-60">
              {loading ? 'Saving your signature…' : `Sign and continue to payment (${plan === 'monthly' ? monthlyShort : annualShort})`}
            </button>
          </div>
        </div>
      </form>
    </main>
  )
}
