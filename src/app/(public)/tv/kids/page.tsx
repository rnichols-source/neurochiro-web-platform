import type { Metadata } from 'next'
import { Card, SourceList, TvPageShell } from '@/components/tv/tv-page-shell'
import { KIDS_HABITS, KIDS_SIGNS, KIDS_SOURCES } from '@/lib/tv/patient-content'

export const metadata: Metadata = {
  title: "Kids' corner | NeuroChiro",
  description: 'Signs to share with your child\u2019s doctor, and good habits for growing kids.',
  alternates: { canonical: 'https://neurochiro.co/tv/kids' },
}

export default function KidsCornerPage() {
  return (
    <TvPageShell eyebrow="Kids' corner" title="Signs worth a closer look" lead="You know your child best. If something seems off, bring it up. Here is what the CDC suggests watching for.">
      <Card title="Talk with your child's doctor if you notice">
        <ul className="list-disc space-y-1 pl-5 text-neuro-gray">
          {KIDS_SIGNS.map((sign) => (
            <li key={sign}>{sign}</li>
          ))}
        </ul>
        <p className="mt-3 text-neuro-gray">Ask about developmental screening. The CDC has free milestone checklists for ages 2 months to 5 years, and a free Milestone Tracker app.</p>
        <p className="mt-3 font-bold">Bring it up at your visit. Your doctor can help decide next steps.</p>
      </Card>
      <Card title="Good habits for growing kids">
        <dl className="space-y-3">
          {KIDS_HABITS.map((habit) => (
            <div key={habit.label}>
              <dt className="font-black">{habit.label}</dt>
              <dd className="text-neuro-gray">{habit.text}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <SourceList items={KIDS_SOURCES} />
    </TvPageShell>
  )
}
