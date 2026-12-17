'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApplicationPlanPicker } from '@/components/applications/ApplicationPlanPicker'
import { FlowProgress } from '@/components/applications/FlowProgress'
import { currencyForCountry } from '@/lib/applications/prices'
import type { BillingCycle, DoctorPlanId, OfferCurrency, PublicTierOffer } from '@/lib/membership-levels'
import { applyStepPath } from '@/lib/applications/apply-nav'
import {
  composeHeardAbout,
  HEARD_ABOUT_CHOICES,
  officeAddressWithPostal,
  parseHeardAbout,
} from '@/lib/applications/answers'
import { chargeCopyFromLabel } from '@/lib/applications/charge-copy'
import { clientGapMessage, gapsBeforeCard, type ApplicationGap } from '@/lib/applications/checklist'
import { applicationSmsConsentError, APPLICATION_SMS_CONSENT } from '@/lib/applications/consent'
import { APPLICATION_COUNTRIES } from '@/lib/applications/countries'
import { flowStepLabel, type ApplicationFlowStep } from '@/lib/applications/flow-steps'
import { applicationMobileHelper, toApplicationE164 } from '@/lib/applications/phone'
import { prepareCardSetup, saveApplyStep } from './actions'

const CardSetup = dynamic(
  () => import('@/components/applications/CardSetup').then((mod) => mod.CardSetup),
  { ssr: false },
)

type Initial = {
  practiceApproach: string
  techniques: string
  usesNervousSystemScans: string
  scanTypes: string
  yearsInPractice: string
  officeAddress: string
  city: string
  state: string
  country: string
  website: string
  instagram: string
  heardAbout: string
  whyJoin: string
  mobile: string
  smsConsent: boolean
  referrerName: string
}

const fieldClass = 'mt-1 w-full min-h-11 rounded-xl border border-black/10 bg-white px-3 py-2 text-base'

export function ApplyForm({
  doctorName,
  doctorEmail,
  canceled,
  resumed,
  referralCode,
  referredBy,
  initialCountry,
  offersByCurrency,
  initialTier,
  initialCycle,
  extraOffice,
  initial,
  initialStep,
}: {
  doctorName: string
  doctorEmail: string
  canceled: boolean
  resumed: boolean
  referralCode: string
  referredBy: string | null
  initialCountry: string
  offersByCurrency: Record<OfferCurrency, PublicTierOffer[]>
  initialTier: DoctorPlanId
  initialCycle: BillingCycle
  extraOffice: string
  initial: Initial
  initialStep: 1 | 2 | 3
}) {
  const heard = parseHeardAbout(initial.heardAbout)
  const [step, setStep] = useState<1 | 2 | 3>(initialStep)
  const [values, setValues] = useState<Initial>({
    ...initial,
    country: initial.country || initialCountry,
    mobile: initial.mobile || '',
    smsConsent: initial.smsConsent === true,
  })
  const [postalCode, setPostalCode] = useState('')
  const [referrerName, setReferrerName] = useState(initial.referrerName || '')
  const [heardChoice, setHeardChoice] = useState(heard.choice)
  const [heardOther, setHeardOther] = useState(heard.other)
  const [plan, setPlan] = useState<BillingCycle>(initialCycle === 'annual' ? 'annual' : 'monthly')
  const [tier, setTier] = useState<DoctorPlanId>(initialTier || 'member')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [clientSecret, setClientSecret] = useState('')
  const [returnUrl, setReturnUrl] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const buttonAlertRef = useRef<HTMLParagraphElement>(null)
  const initialStepRef = useRef(initialStep)
  const flowStep: ApplicationFlowStep = step === 1 ? 2 : step === 2 ? 3 : 4
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
  const offerCurrency = currencyForCountry(values.country || initialCountry) as OfferCurrency
  const offers = offersByCurrency[offerCurrency] || offersByCurrency.USD
  const selectedOffer = offers.find((offer) => offer.tier === tier) || offers[0]
  const tierOpen = selectedOffer ? (plan === 'annual' ? selectedOffer.annualAvailable : selectedOffer.monthlyAvailable) : false
  const chargeCopy = chargeCopyFromLabel(plan === 'annual' ? selectedOffer?.annualLong || '' : selectedOffer?.monthlyLong || '', plan)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  useEffect(() => {
    if (!error) return
    buttonAlertRef.current?.scrollIntoView({ block: 'nearest' })
  }, [error])

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const next = event.state?.applyStep
      if (next === 1 || next === 2 || next === 3) {
        setStep(next)
        setError('')
        setClientSecret('')
      }
    }
    window.addEventListener('popstate', onPop)
    if (window.history.state?.applySeeded) {
      return () => window.removeEventListener('popstate', onPop)
    }
    const current = initialStepRef.current
    const write = (target: 1 | 2 | 3, mode: 'replace' | 'push') => {
      const path = applyStepPath(window.location.pathname, window.location.search, target)
      const state = { applySeeded: true, applyStep: target }
      if (mode === 'replace') window.history.replaceState(state, '', path)
      else window.history.pushState(state, '', path)
    }
    write(1, 'replace')
    for (let next = 2; next <= current; next += 1) write(next as 1 | 2 | 3, 'push')
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  function set<K extends keyof Initial>(key: K, value: Initial[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function showError(message: string) {
    setError(message)
  }

  function pushStep(next: 1 | 2 | 3) {
    setStep(next)
    setClientSecret('')
    const path = applyStepPath(window.location.pathname, window.location.search, next)
    window.history.pushState({ applySeeded: true, applyStep: next }, '', path)
  }

  function goBack() {
    setError('')
    setClientSecret('')
    const current = window.history.state?.applyStep
    if (current === 2 || current === 3) {
      window.history.back()
      return
    }
    setStep((value) => (value === 3 ? 2 : 1))
  }

  function answers() {
    return {
      ...values,
      officeAddress: officeAddressWithPostal(values.officeAddress, postalCode),
      heardAbout: composeHeardAbout(heardChoice, heardOther),
      yearsInPractice: values.yearsInPractice,
      usesNervousSystemScans: values.usesNervousSystemScans === 'yes'
        ? true
        : values.usesNervousSystemScans === 'no'
          ? false
          : '',
      smsConsent: values.smsConsent === true,
    }
  }

  function gapsNow(): ApplicationGap[] {
    return gapsBeforeCard({
      ...answers(),
      email: doctorEmail,
      plan,
      mobile: values.mobile,
      country: values.country,
    })
  }

  function onCountry(country: string) {
    set('country', country)
    setClientSecret('')
  }

  function chooseTier(next: DoctorPlanId) {
    const offer = offers.find((item) => item.tier === next)
    if (!offer) return
    if (plan === 'annual' ? !offer.annualAvailable : !offer.monthlyAvailable) return
    setTier(next)
    setClientSecret('')
  }

  function chooseCycle(next: BillingCycle) {
    const offer = offers.find((item) => item.tier === tier)
    const open = offer ? (next === 'annual' ? offer.annualAvailable : offer.monthlyAvailable) : false
    setPlan(next)
    if (!open) setTier('member')
    setClientSecret('')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const blocked = gapsNow().filter((gap) => {
      if (step === 1) return gap.key === 'practice' || gap.key === 'heard'
      if (step === 2) return ['techniques', 'scans', 'years', 'address', 'city', 'country', 'website', 'instagram'].includes(gap.key)
      return gap.key !== 'card'
    })
    if (blocked.length > 0) {
      showError(clientGapMessage(blocked))
      setLoading(false)
      return
    }
    if (step === 1 || step === 2) {
      const saved = await saveApplyStep(step, { referralCode, referrerName, answers: answers(), membershipPlan: tier, billingCycle: plan })
      if (saved.error) {
        showError(saved.error)
        setLoading(false)
        return
      }
      pushStep(step === 1 ? 2 : 3)
      setLoading(false)
      return
    }

    const mobile = values.mobile.trim()
      ? toApplicationE164(values.mobile, values.country)
      : ''
    if (values.mobile.trim() && !mobile) {
      showError(values.country === 'OTHER'
        ? 'Enter a mobile number with + and the country code.'
        : 'Enter a mobile number for the country you selected.')
      setLoading(false)
      return
    }
    const consentError = applicationSmsConsentError(values.smsConsent)
    if (consentError) {
      showError(consentError)
      setLoading(false)
      return
    }
    if (!termsAccepted) {
      showError('Please confirm you agree to the membership agreement.')
      setLoading(false)
      return
    }
    if (!tierOpen) {
      showError('That level is not open yet. Choose another level.')
      setLoading(false)
      return
    }
    const result = await prepareCardSetup({
      plan,
      membershipPlan: tier,
      referralCode,
      referrerName,
      answers: { ...answers(), mobile: mobile || values.mobile },
      termsAccepted,
    })
    if (result.error) {
      showError(result.error)
      setLoading(false)
      return
    }
    if (result.url) {
      window.location.href = result.url
      return
    }
    if (!result.clientSecret || !result.returnUrl) {
      showError('Stripe could not open the card form. Check the price settings and try again.')
      setLoading(false)
      return
    }
    setReturnUrl(result.returnUrl)
    setClientSecret(result.clientSecret)
    setLoading(false)
  }

  return (
    <form noValidate onSubmit={onSubmit} className={`nc-flow-page mx-auto max-w-5xl space-y-5 overflow-x-hidden px-4 py-6 ${clientSecret ? 'pb-44' : 'pb-40'}`}>
      <div>
        <p className="text-sm font-bold text-neuro-navy">NeuroChiro</p>
        <FlowProgress step={flowStep} />
        <h1 className="mt-1 text-2xl font-bold text-neuro-navy">{flowStepLabel(flowStep)}</h1>
        <p className="mt-2 text-base text-neuro-navy/80">
          {doctorName && step === 1 ? `Your account is saved, Dr. ${doctorName}. ` : ''}
          {step === 1 ? 'How you practice. This stays saved if you leave. You can change your level before you pay.' : null}
          {step === 2 ? 'Your office. This stays saved if you leave. You can change your level before you pay.' : null}
          {step === 3 ? chargeCopy : null}
        </p>
      </div>
      {resumed ? <p className="rounded-xl bg-white px-3 py-2 text-base font-bold text-neuro-navy">Pick up where you left off</p> : null}
      {referredBy ? <p className="rounded-xl bg-white px-3 py-2 text-base text-neuro-navy">Referred by {referredBy}</p> : null}
      {canceled ? <p className="rounded-xl bg-white p-3 text-base">The card form was closed. You can try again when you are ready.</p> : null}
      {error ? <p className="text-base font-bold text-red-700">{error}</p> : null}
      <ApplicationPlanPicker
        offers={offers}
        tier={tier}
        cycle={plan}
        extraOffice={offerCurrency === 'USD' ? extraOffice : ''}
        onTier={chooseTier}
        onCycle={chooseCycle}
      />

      {step === 1 ? (
        <>
          <label className="block text-base font-bold">
            How do you practice, and what is the philosophy of the office?
            <textarea required value={values.practiceApproach} onChange={(event) => set('practiceApproach', event.target.value)} className={`${fieldClass} min-h-28 py-2`} />
            <span className="mt-1 block text-sm font-normal text-neuro-navy/70">A few sentences is enough.</span>
          </label>
          <label className="block text-base font-bold">
            How did you hear about NeuroChiro?
            <select required value={heardChoice} onChange={(event) => setHeardChoice(event.target.value)} className={fieldClass}>
              <option value="">Choose one</option>
              {HEARD_ABOUT_CHOICES.map((choice) => (
                <option key={choice} value={choice}>{choice}</option>
              ))}
              <option value="Other">Other</option>
            </select>
          </label>
          {referredBy ? null : (
            <label className="block text-base font-bold">
              Who referred you? <span className="font-normal text-neuro-navy/70">Optional</span>
              <input value={referrerName} onChange={(event) => setReferrerName(event.target.value)} className={fieldClass} autoComplete="off" />
            </label>
          )}
          {heardChoice === 'Other' ? (
            <label className="block text-base font-bold">
              Tell us a little more
              <input required value={heardOther} onChange={(event) => setHeardOther(event.target.value)} className={fieldClass} />
            </label>
          ) : null}
          <label className="block text-base font-bold">
            Why do you want to join? <span className="font-normal text-neuro-navy/70">Optional</span>
            <textarea value={values.whyJoin} onChange={(event) => set('whyJoin', event.target.value)} className={`${fieldClass} min-h-28 py-2`} />
          </label>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <label className="block text-base font-bold">
            Which techniques do you use?
            <input required value={values.techniques} onChange={(event) => set('techniques', event.target.value)} className={fieldClass} autoComplete="off" />
          </label>
          <fieldset>
            <legend className="text-base font-bold">Do you use nervous system scans, such as INSiGHT, HRV, or thermal?</legend>
            <div className="mt-2 flex gap-3">
              {(['yes', 'no'] as const).map((choice) => (
                <label key={choice} className="flex min-h-11 items-center gap-2 text-base">
                  <input
                    type="radio"
                    name="scans"
                    required
                    checked={values.usesNervousSystemScans === choice}
                    onChange={() => set('usesNervousSystemScans', choice)}
                  />
                  {choice === 'yes' ? 'Yes' : 'No'}
                </label>
              ))}
            </div>
          </fieldset>
          {values.usesNervousSystemScans === 'yes' ? (
            <label className="block text-base font-bold">
              Which scans?
              <input required value={values.scanTypes} onChange={(event) => set('scanTypes', event.target.value)} className={fieldClass} />
            </label>
          ) : null}
          <label className="block text-base font-bold">
            Years in practice
            <input required inputMode="numeric" autoComplete="off" value={values.yearsInPractice} onChange={(event) => set('yearsInPractice', event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            Office address
            <input required autoComplete="street-address" value={values.officeAddress} onChange={(event) => set('officeAddress', event.target.value)} className={fieldClass} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-base font-bold">
              City
              <input required autoComplete="address-level2" value={values.city} onChange={(event) => set('city', event.target.value)} className={fieldClass} />
            </label>
            <label className="block text-base font-bold">
              State or region
              <input autoComplete="address-level1" value={values.state} onChange={(event) => set('state', event.target.value)} className={fieldClass} />
            </label>
          </div>
          <label className="block text-base font-bold">
            Postal code <span className="font-normal text-neuro-navy/70">Optional</span>
            <input autoComplete="postal-code" value={postalCode} onChange={(event) => setPostalCode(event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            Country
            <select required autoComplete="country" value={values.country} onChange={(event) => onCountry(event.target.value)} className={fieldClass}>
              {APPLICATION_COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>{country.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-base font-bold">
            Website
            <input type="url" inputMode="url" autoComplete="url" value={values.website} onChange={(event) => set('website', event.target.value)} className={fieldClass} placeholder="https://" />
          </label>
          <label className="block text-base font-bold">
            Instagram
            <input value={values.instagram} onChange={(event) => set('instagram', event.target.value)} className={fieldClass} placeholder="@yourclinic" autoComplete="off" />
          </label>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <p className="rounded-xl bg-white px-3 py-3 text-base font-bold text-neuro-navy">{chargeCopy}</p>
          <label className="block text-base font-bold">
            Mobile number
            <input
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={values.mobile}
              onChange={(event) => set('mobile', event.target.value)}
              className={fieldClass}
              placeholder={values.country === 'OTHER' ? '+ country code' : ''}
            />
            <span className="mt-1 block text-sm font-normal text-neuro-navy/70">
              {applicationMobileHelper(values.country)}
            </span>
          </label>
          <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
            <input
              type="checkbox"
              required
              className="mt-1 h-5 w-5 shrink-0"
              checked={values.smsConsent}
              onChange={(event) => set('smsConsent', event.target.checked)}
            />
            <span>
              <span className="font-bold">Required. </span>
              {APPLICATION_SMS_CONSENT}
            </span>
          </label>
          <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
            <input
              type="checkbox"
              required
              className="mt-1 h-5 w-5 shrink-0"
              checked={termsAccepted}
              onChange={(event) => { setTermsAccepted(event.target.checked); setClientSecret('') }}
            />
            <span>
              <span className="font-bold">Required. </span>
              I agree to the{' '}
              <a href="/membership-agreement" target="_blank" rel="noopener noreferrer" className="font-bold underline">NeuroChiro Membership Agreement</a>
              {plan === 'monthly' ? ', including the 6-month commitment on the monthly plan' : ''}. I will sign it from the link in my welcome email.
            </span>
          </label>
          {clientSecret ? (
            <CardSetup
              publishableKey={publishableKey}
              clientSecret={clientSecret}
              returnUrl={returnUrl}
              onError={showError}
              onBack={goBack}
            />
          ) : null}
        </>
      ) : null}

      {clientSecret ? null : (
        <div className="nc-flow-cta fixed inset-x-0 bottom-0 z-30 !mb-0 border-t border-black/10 bg-[#F5F3EF]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          <div className="mx-auto flex max-w-2xl flex-col gap-3">
          {error ? <p ref={buttonAlertRef} role="alert" className="text-base font-bold text-red-700">{error}</p> : null}
            {step < 3 ? (
              <button type="submit" disabled={loading} className="min-h-11 w-full rounded-xl bg-neuro-orange px-4 text-base font-bold text-white disabled:opacity-60">
                {loading ? 'Saving…' : 'Continue'}
              </button>
            ) : (
              <button type="submit" disabled={loading || !tierOpen} className="min-h-11 w-full rounded-xl bg-neuro-orange px-4 text-base font-bold text-white disabled:opacity-60">
                {loading ? 'Opening the card form…' : 'Continue to card'}
              </button>
            )}
            {step > 1 ? (
              <button
                type="button"
                disabled={loading}
                onClick={goBack}
                className="min-h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-base font-bold text-neuro-navy disabled:opacity-60"
              >
                Back
              </button>
            ) : null}
          </div>
        </div>
      )}
    </form>
  )
}
