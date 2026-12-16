import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase-admin'
import { createServerSupabase } from '@/lib/supabase-server'
import { isApplicationFlowEnabled } from '@/lib/applications/flag'
import { ensureSignupDoctor } from '@/lib/applications/signup-doctor'
import { loadApplicationGate } from '@/lib/applications/gate'
import { referrerLabelForSlug } from '@/lib/member-referrals/db'
import { MEMBER_REF_COOKIE, persistedRef, withReferralQuery } from '@/lib/member-referrals/logic'
import { extraOfficeCopy } from '@/lib/pricing'
import { aboutSavings } from '@/lib/membership-agreement/commitment'
import { usdMemberPriceCopy } from '@/lib/membership-levels'
import { initialApplicationCountry, visitorCountryForCopy } from '@/lib/applications/visitor-country'
import GetStartedClient from './GetStartedClient'

export default async function GetStartedPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; country?: string }>
}) {
  const params = await searchParams
  const jar = await cookies()
  const referralSlug = persistedRef({
    query: params.ref,
    cookie: jar.get(MEMBER_REF_COOKIE)?.value,
  }) || ''
  const applicationFlow = isApplicationFlowEnabled()
  if (applicationFlow) {
    const supabase = createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
      const role = String((profile as { role?: string | null } | null)?.role || '')
      if (role === 'doctor' || role.startsWith('doctor')) {
        const admin = createAdminClient()
        const { data: doctor } = await admin.from('doctors').select('id').eq('user_id', user.id).maybeSingle()
        const doctorId = doctor?.id || (await ensureSignupDoctor({
          userId: user.id,
          email: user.email || '',
          name: typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '',
          phone: typeof user.user_metadata?.phone === 'string' ? user.user_metadata.phone : '',
          referralCode: referralSlug,
        }))?.id
        if (doctorId) {
          const gate = await loadApplicationGate(doctorId)
          redirect(gate === 'finish' ? withReferralQuery('/doctor/apply', referralSlug) : '/doctor/dashboard')
        }
      }
    }
  }
  let referredBy: string | null = null
  try {
    referredBy = referralSlug ? await referrerLabelForSlug(referralSlug) : null
  } catch {
    referredBy = null
  }
  const memberPrice = usdMemberPriceCopy()
  const requestHeaders = await headers()
  const production = process.env.NODE_ENV === 'production'
  const initialCountry = initialApplicationCountry({ headers: requestHeaders, queryCountry: params.country, production })
  const visitorCountry = visitorCountryForCopy({ headers: requestHeaders, queryCountry: params.country, production })
  return (
    <GetStartedClient
      applicationFlow={applicationFlow}
      referralSlug={referralSlug}
      referredBy={referredBy}
      initialCountry={initialCountry}
      visitorCountry={visitorCountry}
      monthlyLabel={memberPrice.monthlySlash}
      annualLabel={`${memberPrice.annualSlash}, save ${aboutSavings(memberPrice.monthly, memberPrice.annual)}`}
      usdMonthly={memberPrice.monthlyLong}
      usdAnnual={memberPrice.annualLong}
      extraOffice={extraOfficeCopy()}
    />
  )
}
