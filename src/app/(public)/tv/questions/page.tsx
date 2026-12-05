import type { Metadata } from 'next'
import { Card, SourceList, TvPageShell } from '@/components/tv/tv-page-shell'
import { ASK_ME_3, QUESTION_SOURCES, QUESTION_TIPS, VISIT_QUESTIONS } from '@/lib/tv/patient-content'

export const metadata: Metadata = {
  title: 'Questions to ask your doctor today | NeuroChiro',
  description: 'Three questions for every visit, and more to bring along.',
  alternates: { canonical: 'https://neurochiro.co/tv/questions' },
}

export default function QuestionsPage() {
  return (
    <TvPageShell eyebrow="Ask your doctor today" title="Good questions for every visit" lead="Your doctor wants you to understand your care. Asking is part of it.">
      <Card title="Three questions for every visit">
        <ol className="list-decimal space-y-1 pl-5 text-lg font-bold">
          {ASK_ME_3.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
      </Card>
      <Card title="More to bring along">
        <ul className="list-disc space-y-1 pl-5 text-neuro-gray">
          {VISIT_QUESTIONS.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ul>
      </Card>
      <Card title="Tips">
        <ul className="list-disc space-y-1 pl-5 text-neuro-gray">
          {QUESTION_TIPS.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </Card>
      <SourceList items={QUESTION_SOURCES} />
    </TvPageShell>
  )
}
