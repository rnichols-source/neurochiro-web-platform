import type { Metadata } from 'next'
import { Card, SourceList, TvPageShell } from '@/components/tv/tv-page-shell'
import { STRETCH_RULES, STRETCH_SOURCES, STRETCHES } from '@/lib/tv/patient-content'

export const metadata: Metadata = {
  title: 'Stretch of the day | NeuroChiro',
  description: 'Six simple, gentle stretches to follow along with at home or at work.',
  alternates: { canonical: 'https://neurochiro.co/tv/stretch' },
}

export default function StretchPage() {
  return (
    <TvPageShell eyebrow="Stretch of the day" title="Six simple stretches" lead="Short, gentle and easy to follow. Pick one and take a minute for yourself.">
      <Card title="Before you start">
        <ul className="list-disc space-y-1 pl-5 text-neuro-gray">
          {STRETCH_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </Card>
      {STRETCHES.map((stretch) => (
        <Card key={stretch.slug} title={stretch.name}>
          <ol className="list-decimal space-y-1 pl-5 text-neuro-gray">
            {stretch.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-2 font-bold">Hold about 30 seconds. {stretch.repeat}</p>
        </Card>
      ))}
      <SourceList items={STRETCH_SOURCES} />
    </TvPageShell>
  )
}
