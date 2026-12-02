import type { Metadata } from 'next'
import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { activeUsdDoctorPlan } from '@/lib/pricing'
import { EMPTY_FIELDS, type AgreementFields } from '@/lib/membership-agreement/sign-input'
import MembershipAgreementClient from './MembershipAgreementClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Membership agreement | NeuroChiro',
  description: 'Fill in and sign the NeuroChiro membership agreement, then pay to join.',
  robots: { index: false, follow: false },
}

async function prefill(): Promise<{ fields: AgreementFields; isPro: boolean }> {
  const fields = { ...EMPTY_FIELDS }
  try {
    const supabase = createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { fields, isPro: false }
    const { data: d } = await createAdminClient()
      .from('doctors')
      .select('first_name, last_name, clinic_name, email, phone, address, city, state, zip_code, country, membership_tier')
      .eq('user_id', user.id)
      .maybeSingle()
    fields.email = user.email || ''
    if (!d) return { fields, isPro: false }
    return {
      isPro: d.membership_tier === 'pro',
      fields: {
        ...fields,
        fullName: `${d.first_name || ''} ${d.last_name || ''}`.trim(),
        practiceName: d.clinic_name || '',
        email: user.email || d.email || '',
        phone: d.phone || '',
        address: d.address || '',
        city: d.city || '',
        state: d.state || '',
        postalCode: d.zip_code || '',
        country: d.country || 'US',
      },
    }
  } catch {
    return { fields, isPro: false }
  }
}

export default async function MembershipAgreementPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; source?: string; canceled?: string }>
}) {
  const params = await searchParams
  const plan = params.plan === 'annual' ? 'annual' : 'monthly'
  const rate = activeUsdDoctorPlan()
  const { fields, isPro } = await prefill()

  if (isPro) {
    return (
      <main className="min-h-dvh bg-neuro-cream px-4 py-16">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow">
          <h1 className="text-2xl font-bold text-neuro-navy">You are already a member</h1>
          <p className="mt-2 text-base text-neuro-navy/80">There is nothing to sign or pay here.</p>
          <Link href="/doctor/billing" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-neuro-orange px-5 font-bold text-white">Go to billing</Link>
        </div>
      </main>
    )
  }

  return (
    <MembershipAgreementClient
      initialPlan={plan}
      source={(params.source || '').slice(0, 40)}
      initialFields={fields}
      monthlyLabel={rate.perMonthLong}
      annualLabel={rate.perYearLong}
      monthlyShort={rate.perMonth}
      annualShort={rate.perYear}
      savings={rate.annualSavings}
    />
  )
}
