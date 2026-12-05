import type { Metadata } from 'next'
import { Card, SourceList, TvPageShell } from '@/components/tv/tv-page-shell'
import { TIPS } from '@/lib/tv/patient-content'

export const metadata: Metadata = {
  title: 'Sleep, screen time and stress tips | NeuroChiro',
  description: 'Simple, sourced tips for better sleep, smarter screen time and easier stress.',
  alternates: { canonical: 'https://neurochiro.co/tv/tips' },
}

export default function TipsPage() {
  return (
    <TvPageShell eyebrow="Daily tips" title="Sleep, screens and stress" lead="Three small areas that touch every day. Pick one idea to try this week.">
      {TIPS.map((tip) => (
        <Card key={tip.id} title={tip.title}>
          <ul className="list-disc space-y-1 pl-5 text-neuro-gray">
            {tip.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-3 font-bold">{tip.note}</p>
          <div className="mt-3">
            <SourceList items={tip.sources} />
          </div>
        </Card>
      ))}
    </TvPageShell>
  )
}
