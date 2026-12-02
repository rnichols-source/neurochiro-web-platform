'use client'

import { useState, type FormEvent } from 'react'
import { AgreementSigner, type SignerState } from '@/components/membership-agreement/AgreementSigner'
import { PrintButton } from '@/components/membership-agreement/PrintButton'
import { validateSignInput, type AgreementFields } from '@/lib/membership-agreement/sign-input'
import type { AgreementPlan } from '@/lib/membership-agreement/text'
import { submitSignature } from './actions'

export type PlanOption = { plan: AgreementPlan; label: string }

export default function SigningClient({
  token,
  initialFields,
  knownPlan,
  planOptions,
}: {
  token: string
  initialFields: AgreementFields
  /** Set when we know the member's plan from their subscription. Null shows a plan choice. */
  knownPlan: AgreementPlan | null
  planOptions: PlanOption[]
}) {
  const [plan, setPlan] = useState<AgreementPlan>(knownPlan || 'monthly')
  const [signer, setSigner] = useState<SignerState>({
    ...initialFields,
    signedName: '',
    agreed: false,
    esignConsent: false,
    initialRenewal: false,
    initialLikeness: false,
    initialLiability: false,
    signatureImage: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState<{ email: string } | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    const check = validateSignInput({ ...signer, plan })
    if (!check.ok) {
      setError(check.error)
      return
    }
    setLoading(true)
    const result = await submitSignature({ token, plan, agreement: signer })
    setLoading(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setDone({ email: result.email })
    window.scrollTo({ top: 0 })
  }

  if (done) {
    return (
      <div className="space-y-4 rounded-2xl bg-white p-6 shadow">
        <h1 className="font-heading text-2xl font-black text-neuro-navy">Signed. Thank you.</h1>
        <p className="text-base text-neuro-navy/80">
          Your membership agreement is signed. A copy with your signing certificate is on its way to {done.email}.
        </p>
        <a
          href={`/agreement/sign/${token}/copy`}
          className="inline-flex min-h-11 items-center rounded-xl bg-neuro-orange px-5 font-bold text-white"
        >
          Download your signed copy
        </a>
      </div>
    )
  }

  const chosen = planOptions.find((option) => option.plan === plan)

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {knownPlan ? null : (
        <fieldset className="space-y-2 rounded-xl bg-white p-4">
          <legend className="text-base font-bold text-neuro-navy">Which plan did you choose?</legend>
          {planOptions.map((option) => (
            <label key={option.plan} className="flex min-h-11 items-center gap-2 text-base text-neuro-navy">
              <input type="radio" name="plan" checked={plan === option.plan} onChange={() => setPlan(option.plan)} />
              <span>{option.plan === 'monthly' ? 'Monthly' : 'Annual'}: {option.label}</span>
            </label>
          ))}
        </fieldset>
      )}
      <AgreementSigner value={signer} onChange={setSigner} plan={plan} priceLabel={chosen?.label || ''} />
      {error ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-3 text-base font-bold text-red-800">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 rounded-xl bg-neuro-orange px-6 text-base font-bold text-white disabled:opacity-60"
        >
          {loading ? 'Saving your signature…' : 'Submit signed agreement'}
        </button>
        <PrintButton label="Print" />
      </div>
    </form>
  )
}
