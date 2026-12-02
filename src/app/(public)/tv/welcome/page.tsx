import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { stripe } from '@/lib/stripe'
import { isTvMetadata, recordTvCheckout } from '@/lib/tv/fulfill'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Welcome to NeuroChiro TV | NeuroChiro', robots: { index: false } }

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pb-20 pt-28">
      <h1 className="text-3xl font-black text-neuro-navy">{title}</h1>
      <div className="mt-4 space-y-4 text-gray-700">{children}</div>
    </main>
  )
}

export default async function TvWelcomePage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const sessionId = (await searchParams).session_id || ''
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) redirect('/tv')

  let token: string | null = null
  let paid = false
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (isTvMetadata(session.metadata) && session.status === 'complete') {
      paid = true
      const recorded = await recordTvCheckout(session)
      if ('row' in recorded) token = recorded.row.intakeToken
    }
  } catch {
    // fall through to the message below
  }
  if (token) redirect(`/tv/intake/${token}`)

  if (paid) {
    return (
      <Shell title="You're in. Thank you!">
        <p>Your NeuroChiro TV payment went through. We are setting up your account now.</p>
        <p>Check your inbox for a welcome email with a link to finish your setup. If it does not arrive within an hour, email <a className="font-bold text-neuro-orange-ink underline" href="mailto:support@neurochirodirectory.com">support@neurochirodirectory.com</a>.</p>
      </Shell>
    )
  }
  return (
    <Shell title="We could not find that checkout">
      <p>If you just paid, give it a minute and refresh this page. Otherwise you can start again from the plans page.</p>
      <Link href="/tv#pricing" className="inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-5 font-bold text-white">Back to NeuroChiro TV</Link>
    </Shell>
  )
}
