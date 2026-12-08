import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase-admin'
import { listingDisplayName } from '@/lib/listing-display'
import { isValidCode } from '@/lib/tv/qr'
import { codeByValue } from '@/lib/tv/qr-store'
import { NoteForm } from './NoteForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Say hello | NeuroChiro', robots: { index: false, follow: false } }

export default async function TvHelloPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  if (!isValidCode(code)) notFound()
  const row = await codeByValue(code)
  if (!row || !row.active || !row.doctorId) notFound()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: doctor } = await (createAdminClient() as any)
    .from('doctors')
    .select('slug, first_name, last_name, clinic_name, city, state, co_owners, photo_url')
    .eq('id', row.doctorId)
    .maybeSingle()
  if (!doctor) notFound()
  const practiceName = listingDisplayName(doctor)
  const place = [doctor.city, doctor.state].filter(Boolean).join(', ')
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pb-20 pt-24">
      <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">You scanned the screen</p>
      <h1 className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">Say hello to {practiceName}</h1>
      {place ? <p className="mt-1 text-sm text-gray-600">{place}</p> : null}
      <p className="mt-3 text-gray-700">Leave your details and the office will reach out about what you saw on the screen.</p>
      <NoteForm code={code} practiceName={practiceName} />
      {doctor.slug ? (
        <p className="mt-6 text-center text-sm">
          <Link href={`/directory/${doctor.slug}?utm_source=neurochiro_tv&utm_medium=qr&utm_campaign=${row.slideKey}&utm_content=${row.officeCode}`} className="font-bold text-neuro-orange-ink underline">
            See the {practiceName} profile instead
          </Link>
        </p>
      ) : null}
    </main>
  )
}
