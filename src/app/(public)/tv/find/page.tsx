import type { Metadata } from 'next'
import { DoctorSharePicker } from '@/components/tv/doctor-share-picker'
import { TvPageShell } from '@/components/tv/tv-page-shell'

export const metadata: Metadata = {
  title: 'Find a NeuroChiro doctor for someone you love | NeuroChiro',
  description: 'Family or friends in another city? Find a NeuroChiro doctor near them and text them the profile.',
  alternates: { canonical: 'https://neurochiro.co/tv/find' },
}

export default function FindDoctorForSomeonePage() {
  return (
    <TvPageShell
      eyebrow="Family in another city?"
      title="Find a NeuroChiro doctor for someone you love"
      lead="Type the city or state where they live. Pick a doctor, then tap once to text the profile to them."
      disclaimer={false}
      cta={false}
    >
      <DoctorSharePicker mode="family" />
    </TvPageShell>
  )
}
