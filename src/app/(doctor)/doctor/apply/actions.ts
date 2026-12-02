'use server'

import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { currencyForAnswers, validateAnswers, validateStep1, validateStep2 } from '@/lib/applications/answers'
import { applicationSmsConsentError } from '@/lib/applications/consent'
import { applicationReturnUrl, cardElementsEnabled, createCardSetupIntent, createSetupCheckout, readPriceAmount } from '@/lib/applications/billing'
import { chargeCopyFromLabel } from '@/lib/applications/charge-copy'
import { clientGapMessage, gapsBeforeCard } from '@/lib/applications/checklist'
import { ensureSignupDoctor } from '@/lib/applications/signup-doctor'
import { isApplicationFlowEnabled } from '@/lib/applications/flag'
import { currencyForCountry, planLabel, priceIdFor, type BillingCycle, type DoctorCurrency } from '@/lib/applications/prices'
import { ensureDraftApplication, loadApplicationByDoctor, saveAnswers, saveDraftStep, savePlan } from '@/lib/applications/store'
import { rememberApplicantReferral } from '@/lib/member-referrals/db'
import { MEMBER_REF_COOKIE, persistedRef } from '@/lib/member-referrals/logic'
import { cookies } from 'next/headers'
import { reusableAgreement, signAgreement } from '@/lib/membership-agreement/sign'

export type PlanChoice = {
  cycle: BillingCycle
  label: string
  available: boolean
  priceId: string
}

async function requireDoctor() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sign in to continue your application.' as const }
  const admin = createAdminClient()
  const { data: doctor } = await admin
    .from('doctors')
    .select('id, first_name, last_name, email, country, city, clinic_name, phone')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!doctor) {
    const repaired = await ensureSignupDoctor({
      userId: user.id,
      email: user.email || '',
      name: typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '',
      phone: typeof user.user_metadata?.phone === 'string' ? user.user_metadata.phone : '',
    })
    if (!repaired) return { error: 'Your doctor profile is not ready yet.' as const }
    const again = await admin.from('doctors').select('id, first_name, last_name, email, country, city, clinic_name, phone').eq('id', repaired.id).maybeSingle()
    if (!again.data) return { error: 'Your doctor profile is not ready yet.' as const }
    return { user, doctor: again.data, email: user.email || again.data.email || '' }
  }
  return { user, doctor, email: user.email || doctor.email || '' }
}

export async function plansForCountry(country: string): Promise<{ currency: DoctorCurrency; plans: PlanChoice[] }> {
  const currency = currencyForAnswers(country || 'US')
  const cycles: BillingCycle[] = ['monthly', 'annual']
  const plans = await Promise.all(cycles.map(async (cycle) => {
    const priceId = priceIdFor(currency, cycle)
    const price = priceId ? await readPriceAmount(priceId) : null
    const currencyMatches = !price || price.currency === currency.toLowerCase()
    return {
      cycle,
      priceId,
      available: Boolean(priceId) && currencyMatches,
      label: planLabel(currency, cycle, currencyMatches ? price?.unitAmount : null),
    }
  }))
  return { currency, plans: plans.filter((plan) => plan.available) }
}

async function keptReferral(requested: string | undefined, typedName: string | null | undefined, doctorId: string): Promise<string> {
  const jar = await cookies()
  const slug = persistedRef({
    query: requested,
    cookie: jar.get(MEMBER_REF_COOKIE)?.value,
  })
  const saved = await rememberApplicantReferral({
    applicantDoctorId: doctorId,
    requestedSlug: slug,
    typedName,
  })
  return (saved.slug || '').slice(0, 80)
}

export async function saveApplyStep(step: 1 | 2, input: {
  answers: unknown
  referralCode?: string
  referrerName?: string | null
}): Promise<{ error?: string }> {
  if (!isApplicationFlowEnabled()) return { error: 'Applications are not open yet.' }
  const session = await requireDoctor()
  if ('error' in session) return { error: session.error }
  const ready = await ensureDraftApplication({
    doctorId: session.doctor.id,
    userId: session.user.id,
    email: session.email,
    referralCode: input.referralCode,
  })
  if (!ready) return { error: 'We could not save the application. The database step may still need to be run.' }

  const referralCode = await keptReferral(input.referralCode, input.referrerName, session.doctor.id)
  if (step === 1) {
    const parsed = validateStep1(input.answers)
    if (!parsed.ok) return { error: parsed.error }
    const saved = await saveDraftStep({
      doctorId: session.doctor.id,
      userId: session.user.id,
      stepReached: 2,
      referralCode,
      fields: {
        practice_approach: parsed.value.practiceApproach,
        heard_about: parsed.value.heardAbout,
        why_join: parsed.value.whyJoin || null,
      },
    })
    if (!saved) return { error: 'We could not save your answers. Please try again.' }
    return {}
  }

  const parsed = validateStep2(input.answers)
  if (!parsed.ok) return { error: parsed.error }
  const saved = await saveDraftStep({
    doctorId: session.doctor.id,
    userId: session.user.id,
    stepReached: 3,
    referralCode,
    fields: {
      techniques: parsed.value.techniques,
      uses_nervous_system_scans: parsed.value.usesNervousSystemScans,
      scan_types: parsed.value.scanTypes || null,
      years_in_practice: parsed.value.yearsInPractice,
      office_address: parsed.value.officeAddress,
      city: parsed.value.city,
      state: parsed.value.state || null,
      country: parsed.value.country,
      website: parsed.value.website || null,
      instagram: parsed.value.instagram || null,
    },
    contact: parsed.value.mobileE164
      ? { mobileE164: parsed.value.mobileE164, smsConsent: parsed.value.smsConsent }
      : null,
  })
  if (!saved) return { error: 'We could not save your answers. Please try again.' }
  return {}
}

export async function prepareCardSetup(input: {
  answers: unknown
  plan: BillingCycle
  referralCode?: string
  referrerName?: string | null
  /** Filled-in, signed membership agreement. Required before the card form opens. */
  agreement?: unknown
  /** A signature already made on this application for this plan. Lets Back and Continue skip re-signing. */
  agreementId?: string
}): Promise<{ error?: string; url?: string; clientSecret?: string; chargeCopy?: string; returnUrl?: string; agreementId?: string }> {
  if (!isApplicationFlowEnabled()) return { error: 'Applications are not open yet.' }
  const session = await requireDoctor()
  if ('error' in session) return { error: session.error }
  if (input.plan !== 'monthly' && input.plan !== 'annual') return { error: 'Choose monthly or annual.' }

  const ready = await ensureDraftApplication({
    doctorId: session.doctor.id,
    userId: session.user.id,
    email: session.email,
    referralCode: input.referralCode,
  })
  if (!ready) return { error: 'We could not save the application. The database step may still need to be run.' }

  const existing = await loadApplicationByDoctor(session.doctor.id)
  if (!existing?.id) return { error: 'The application record is missing.' }
  const source = input.answers && typeof input.answers === 'object' ? input.answers as Record<string, unknown> : {}
  const mobile = typeof source.mobile === 'string' && source.mobile.trim()
    ? source.mobile
    : (existing.mobileE164 || '')
  const parsed = validateAnswers({
    ...source,
    mobile,
    country: source.country || existing.answers.country,
    smsConsent: source.smsConsent === true || existing.smsConsent === true,
  })
  if (!parsed.ok) return { error: parsed.error }
  const gaps = gapsBeforeCard({
    ...parsed.value,
    mobile: parsed.value.mobileE164,
    email: session.email,
    plan: input.plan,
  })
  if (gaps.length > 0) return { error: clientGapMessage(gaps) }
  const consentError = applicationSmsConsentError(source.smsConsent)
  if (consentError) return { error: consentError }

  const referralCode = await keptReferral(input.referralCode, input.referrerName, session.doctor.id)
  const saved = await saveAnswers(session.doctor.id, session.user.id, parsed.value, referralCode)
  if (!saved) return { error: 'We could not save your answers. Please try again.' }

  const currency = currencyForAnswers(parsed.value.country)
  const priceId = priceIdFor(currency, input.plan)
  if (!priceId) return { error: `The ${currency} ${input.plan} price is not configured yet.` }
  const price = await readPriceAmount(priceId)
  if (price && price.currency !== currency.toLowerCase()) {
    return { error: 'That price does not match the country you selected.' }
  }
  const label = planLabel(currency, input.plan, price?.unitAmount)
  const chargeCopy = chargeCopyFromLabel(label, input.plan)
  const name = `${session.doctor.first_name || ''} ${session.doctor.last_name || ''}`.trim()

  // Every new member signs the membership agreement before the card form opens.
  let agreementId = ''
  const reused = await reusableAgreement(input.agreementId, { applicationId: existing.id, plan: input.plan })
  if (reused) {
    agreementId = reused.id
  } else {
    const signed = await signAgreement({
      raw: input.agreement,
      plan: input.plan,
      source: 'application',
      currency,
      priceLabel: label,
      userId: session.user.id,
      doctorId: session.doctor.id,
      applicationId: existing.id,
    })
    if ('error' in signed) return { error: signed.error }
    agreementId = signed.agreement.id
  }

  try {
    const card = cardElementsEnabled()
      ? await createCardSetupIntent({
        customerId: existing.stripeCustomerId,
        email: session.email,
        name,
        priceId,
        applicationId: existing.id,
        doctorId: session.doctor.id,
        userId: session.user.id,
        plan: input.plan,
        agreementId,
      })
      : await createSetupCheckout({
        customerId: existing.stripeCustomerId,
        email: session.email,
        name,
        currency,
        priceId,
        applicationId: existing.id,
        doctorId: session.doctor.id,
        userId: session.user.id,
        plan: input.plan,
        chargeCopy,
        agreementId,
      })
    await savePlan(session.doctor.id, {
      plan: input.plan,
      currency,
      priceId,
      priceLabel: label,
      customerId: card.customerId,
    })
    if (session.user.id) {
      const admin = createAdminClient()
      await admin.from('profiles').update({ stripe_customer_id: card.customerId }).eq('id', session.user.id)
    }
    const jar = await cookies()
    jar.delete(MEMBER_REF_COOKIE)
    if ('clientSecret' in card) {
      return { clientSecret: card.clientSecret, chargeCopy, returnUrl: applicationReturnUrl(), agreementId }
    }
    return { url: card.url, chargeCopy, agreementId }
  } catch (error) {
    console.error('[application] card setup failed', error instanceof Error ? error.name : 'error')
    const message = error instanceof Error ? error.message : ''
    const safe = message.startsWith('That Stripe price') || message.startsWith('Stripe did not')
      ? message
      : 'Stripe could not open the card form. Check the price settings and try again.'
    return { error: safe }
  }
}

export async function loadApplyState() {
  if (!isApplicationFlowEnabled()) return { enabled: false as const }
  const session = await requireDoctor()
  if ('error' in session) return { enabled: true as const, error: session.error }
  const application = await loadApplicationByDoctor(session.doctor.id)
  const country = application?.answers.country || currencyCountry(session.doctor.country)
  const plans = await plansForCountry(country)
  return {
    enabled: true as const,
    doctorId: session.doctor.id,
    doctorName: session.doctor.first_name || '',
    agreementPrefill: {
      fullName: `${session.doctor.first_name || ''} ${session.doctor.last_name || ''}`.trim(),
      practiceName: session.doctor.clinic_name || '',
      phone: session.doctor.phone || '',
    },
    email: session.email,
    country,
    application,
    plans,
  }
}

function currencyCountry(country: string | null): string {
  const code = (country || 'US').toUpperCase()
  if (code === 'UK') return 'GB'
  return currencyForCountry(code) === 'USD' && code !== 'US' && code !== 'OTHER' ? 'OTHER' : code
}
