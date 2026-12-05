import type { Metadata } from 'next'
import { Card, SourceList, TvPageShell } from '@/components/tv/tv-page-shell'
import { KIDS_HABITS, KIDS_NERVOUS, KIDS_RESEARCH, KIDS_SIGNS, KIDS_SOURCES } from '@/lib/tv/patient-content'

export const metadata: Metadata = {
  title: "Your child's nervous system | Kids' corner | NeuroChiro",
  description:
    'The nervous system coordinates your child\u2019s growth and development. Our doctors\u2019 view, what the research says, signs to bring up at your visit, and good habits for growing kids.',
  alternates: { canonical: 'https://neurochiro.co/tv/kids' },
}

export default function KidsCornerPage() {
  return (
    <TvPageShell
      eyebrow="Kids' corner"
      title="Your child's nervous system"
      lead="The nervous system coordinates every part of a child's body, including growth and development. Here is why NeuroChiro doctors check kids, what the research says, and what to bring up at your visit."
    >
      {KIDS_NERVOUS.map((item) => (
        <Card key={item.label} title={item.label}>
          <p className="text-neuro-gray">{item.text}</p>
        </Card>
      ))}
      <Card title="What the research says">
        <dl className="space-y-3">
          {KIDS_RESEARCH.map((item) => (
            <div key={item.label}>
              <dt className="font-black">{item.label}</dt>
              <dd className="text-neuro-gray">{item.text}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card title="Signs to bring up at your visit">
        <p className="text-neuro-gray">You know your child best. If you notice any of these, tell your child&apos;s doctor. Here is what the CDC suggests watching for.</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-neuro-gray">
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
