import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase-admin'
import { isMissingColumn } from '@/lib/leads/schema'

export async function AlertPhonePrompt({ doctorId }: { doctorId: string }) {
  const admin = createAdminClient() as any
  const full = await admin
    .from('doctors')
    .select('country, lead_alert_phones, sms_alerts_enabled, email')
    .eq('id', doctorId)
    .maybeSingle()
  if (full.error && isMissingColumn(full.error)) return null
  const data = full.data
  if (!data) return null
  const country = String(data.country || 'United States').trim().toLowerCase()
  const usOrCa = !country || country === 'united states' || country === 'us' || country === 'usa' || country === 'canada' || country === 'ca'
  const phones = Array.isArray(data.lead_alert_phones) ? data.lead_alert_phones.filter((value: unknown) => typeof value === 'string' && value.trim()) : []
  const missingPhone = usOrCa && phones.length === 0
  const missingEmail = !String(data.email || '').trim()
  if (!missingPhone && !missingEmail) return null
  return (
    <section className="rounded-[26px] border border-[#F3D2BE] bg-[#FFF7ED] p-5">
      <p className="text-[12px] font-extrabold tracking-[0.1em] text-[#D66829]" style={{ textTransform: 'uppercase' }}>Patient request alerts</p>
      <h2 className="mt-2 text-[20px] font-extrabold text-[#15202B]">
        {missingPhone ? 'Add a mobile so new patient requests can text you' : 'Add an email so new patient requests can reach you'}
      </h2>
      <p className="mt-1 text-[14px] text-[#5b6773]">
        {missingPhone
          ? 'Email still goes out. A mobile lets us text you the request and the follow-up reminders, with links to log the outcome.'
          : 'Without an email on file, we cannot send the request to your office. Add one in settings.'}
      </p>
      <Link href="/doctor/settings" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white">
        Open settings
      </Link>
    </section>
  )
}
