import type { Metadata } from 'next'
import { DoctorSharePicker } from '@/components/tv/doctor-share-picker'
import { TvPageShell } from '@/components/tv/tv-page-shell'

export const metadata: Metadata = {
  title: 'Share your chiropractor | NeuroChiro',
  description: 'Find your NeuroChiro doctor and send their profile to a friend in one tap.',
  alternates: { canonical: 'https://neurochiro.co/tv/share' },
}

export default function ShareYourChiropractorPage() {
  return (
    <TvPageShell
      eyebrow="Share your chiropractor"
      title="Know someone who could use a good chiropractor?"
      lead="Find your doctor, then tap once to text their profile to a friend. A friendly message is already written for you."
      disclaimer={false}
      cta={false}
    >
      <DoctorSharePicker mode="mine" />
    </TvPageShell>
  )
}
