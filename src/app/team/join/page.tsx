import type { Metadata } from 'next'
import { createServerSupabase } from '@/lib/supabase-server'
import { readInvite } from './actions'
import JoinForm from './JoinForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Set up your team login | NeuroChiro', robots: { index: false, follow: false } }

export default async function TeamJoinPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : ''
  const invite = token ? await readInvite(token) : null
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  const signedInEmail = user?.email ? user.email.toLowerCase() : null

  return (
    <main className="min-h-dvh bg-[#F5F3EF] px-4 py-10" style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}>
      <div className="mx-auto max-w-md rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-sm">
        <p className="text-sm font-extrabold uppercase tracking-wide text-[#D66829]">NeuroChiro team login</p>
        {!invite ? (
          <>
            <h1 className="mt-2 text-2xl font-extrabold text-[#1E2D3B]">This link has ended</h1>
            <p className="mt-2 text-[15px] text-[#5b6773]">Invite links work once and end after 7 days. Ask the doctor or office manager to send you a new one.</p>
          </>
        ) : (
          <>
            <h1 className="mt-2 text-2xl font-extrabold text-[#1E2D3B]">Join {invite.clinicName || 'your office'}</h1>
            <p className="mt-2 text-[15px] text-[#5b6773]">This login is for <strong className="text-[#1E2D3B]">{invite.email}</strong>. It is yours alone. Please do not share it.</p>
            <JoinForm token={token} email={invite.email} name={invite.name} signedInEmail={signedInEmail} />
          </>
        )}
      </div>
    </main>
  )
}
