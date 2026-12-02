import type { Metadata } from 'next'
import { createAdminClient } from '@/lib/supabase-admin'
import { activeUsdDoctorPlan } from '@/lib/pricing'
import { signedAtLabel } from '@/lib/membership-agreement/copy'
import { EMPTY_FIELDS, type AgreementFields } from '@/lib/membership-agreement/sign-input'
import { markViewed, requestByToken, type SigningRequest } from '@/lib/membership-agreement/store'
import { AGREEMENT_NOTICE_EMAIL, AGREEMENT_TITLE, AGREEMENT_VERSION } from '@/lib/membership-agreement/text'
import { looksLikeToken } from '@/lib/membership-agreement/tokens'
import SigningClient, { type PlanOption } from './SigningClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Sign your membership agreement | NeuroChiro',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="nc-agreement-print min-h-dvh bg-neuro-cream px-4 pb-16 pt-28">
      <div className="mx-auto max-w-3xl space-y-5">{children}</div>
    </main>
  )
}

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <Shell>
      <div className="rounded-2xl bg-white p-8 text-center shadow">
        <h1 className="font-heading text-2xl font-black text-neuro-navy">{title}</h1>
        <p className="mt-2 text-base text-neuro-navy/80">{body}</p>
      </div>
    </Shell>
  )
}

async function prefillFields(request: SigningRequest): Promise<AgreementFields> {
  const fields: AgreementFields = {
    ...EMPTY_FIELDS,
    fullName: request.fullName,
    practiceName: request.practiceName,
    email: request.email,
    phone: request.phone,
  }
  if (!request.doctorId) return fields
  try {
    const { data } = await createAdminClient()
      .from('doctors')
      .select('address, city, state, zip_code, country, website_url, instagram_url')
      .eq('id', request.doctorId)
      .maybeSingle()
    if (!data) return fields
    const d = data as Record<string, unknown>
    const s = (key: string) => (typeof d[key] === 'string' ? (d[key] as string) : '')
    return {
      ...fields,
      address: s('address'),
      city: s('city'),
      state: s('state'),
      postalCode: s('zip_code'),
      country: s('country') || 'US',
      website: s('website_url'),
      instagram: s('instagram_url').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '@').replace(/\/$/, ''),
    }
  } catch {
    return fields
  }
}

export default async function SignAgreementPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const invalid = (
    <Notice
      title="This signing link is not valid"
      body={`It may be mistyped or replaced by a newer one. Email ${AGREEMENT_NOTICE_EMAIL} and we will send you a fresh link.`}
    />
  )
  if (!looksLikeToken(token)) return invalid

  let request: SigningRequest | null = null
  try {
    request = await requestByToken(token)
  } catch {
    request = null
  }
  if (!request) return invalid

  if (request.signedAt) {
    return (
      <Shell>
        <div className="space-y-4 rounded-2xl bg-white p-8 shadow">
          <h1 className="font-heading text-2xl font-black text-neuro-navy">Your agreement is signed</h1>
          <p className="text-base text-neuro-navy/80">
            You signed the {AGREEMENT_TITLE} on {signedAtLabel(request.signedAt)}. Nothing more to do here.
          </p>
          <a
            href={`/agreement/sign/${token}/copy`}
            className="inline-flex min-h-11 items-center rounded-xl bg-neuro-orange px-5 font-bold text-white"
          >
            Download your signed copy
          </a>
        </div>
      </Shell>
    )
  }

  await markViewed(request.id).catch(() => undefined)
  const fields = await prefillFields(request)
  const rate = activeUsdDoctorPlan()
  const options: PlanOption[] = [
    { plan: 'monthly', label: request.plan === 'monthly' && request.priceLabel ? request.priceLabel : rate.perMonthLong },
    { plan: 'annual', label: request.plan === 'annual' && request.priceLabel ? request.priceLabel : rate.perYearLong },
  ]

  return (
    <Shell>
      <header className="space-y-2">
        <h1 className="font-heading text-3xl font-black text-neuro-navy">Sign your membership agreement</h1>
        <p className="text-base text-neuro-navy/80">
          Your details are filled in. Check them, read the agreement, initial, and sign. It takes about two minutes. Version {AGREEMENT_VERSION}.
        </p>
      </header>
      <SigningClient token={token} initialFields={fields} knownPlan={request.plan} planOptions={options} />
    </Shell>
  )
}
