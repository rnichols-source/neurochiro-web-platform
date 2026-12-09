import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BILLING_LABEL, TIER_LABEL } from '@/lib/tv/plans'
import { tvByToken } from '@/lib/tv/store'
import { IntakeForm } from './IntakeForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Set up NeuroChiro TV | NeuroChiro', robots: { index: false, follow: false } }

export default async function TvIntakePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const row = await tvByToken(token)
  if (!row) notFound()
  const a = row.shippingAddress || {}
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 pb-20 pt-28">
      <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">NeuroChiro TV</p>
      <h1 className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">{row.intakeCompletedAt ? 'Your setup details' : "You're in. Let's set up your screen."}</h1>
      <p className="mt-3 text-gray-700">
        Plan: <strong>{TIER_LABEL[row.tier]}</strong>, {BILLING_LABEL[row.billing].toLowerCase()}, {row.screens} TV{row.screens === 1 ? '' : 's'}
        {row.isMember ? ' (member price)' : ''}. {row.intakeCompletedAt ? 'You can update anything below.' : 'This takes about three minutes.'}
      </p>
      <IntakeForm
        token={token}
        tier={row.tier}
        hasLogo={Boolean(row.logoPath)}
        isMember={row.isMember}
        photoCount={row.intakeExtra?.photoPaths.length ?? 0}
        defaults={{
          practiceName: row.practiceName || '',
          contactName: row.contactName || '',
          contactPhone: row.contactPhone || '',
          website: row.website || '',
          screens: row.screens,
          brandColors: row.brandColors || '',
          services: row.services || '',
          offer: row.offer || '',
          shippingName: row.shippingName || row.practiceName || '',
          line1: a.line1 || '',
          line2: a.line2 || '',
          city: a.city || '',
          state: a.state || '',
          postal_code: a.postal_code || '',
          notes: (row.notes || '').split('--- Intake details ---')[0].trim(),
          bookingUrl: row.intakeExtra?.bookingUrl || '',
          googleReviewUrl: row.intakeExtra?.googleReviewUrl || '',
          instagram: row.intakeExtra?.instagramUrl || '',
          facebook: row.intakeExtra?.facebookUrl || '',
          otherSocial: row.intakeExtra?.otherSocial || '',
          hours: row.intakeExtra?.hours || '',
          teamNotes: row.intakeExtra?.teamNotes || '',
          wifiSsid: row.wifiSsid || '',
          wifiSecurity: row.wifiSecurity || 'WPA2',
          wifiNote: row.wifiNote || '',
        }}
        wifiHidden={row.wifiHidden}
        hasSavedWifiPassword={row.wifiHasPassword}
      />
    </main>
  )
}
