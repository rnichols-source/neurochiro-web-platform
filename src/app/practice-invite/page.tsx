import type { Metadata } from 'next'
import Link from 'next/link'
import { loadInviteFromCookie } from '@/lib/patient-import/claim'
import { patientImportEnabled } from '@/lib/patient-import/config'
import { PATIENT_CONSENTS } from '@/lib/patient-import/messages'
import { InviteChoices } from './invite-choices'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Your NeuroChiro invitation', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function PracticeInvitePage({ searchParams }: { searchParams: Promise<{ choice?: string }> }) {
  const { choice } = await searchParams
  const invite = patientImportEnabled() ? await loadInviteFromCookie() : null
  return (
    <main className="mx-auto min-h-dvh max-w-[560px] px-5 py-10 text-[#15202B]">
      <p className="text-[14px] font-extrabold text-[#0E857A]">NeuroChiro</p>
      {!invite || !['pending', 'invited', 'activated'].includes(invite.status) ? (
        <section className="mt-4 rounded-2xl bg-white p-6">
          <h1 className="text-[24px] font-extrabold">This invitation is not active</h1>
          <p className="mt-2 text-[15px] text-[#5b6773]">It may have expired, or you already chose not to join. If you think this is a mistake, email support@neurochiro.co.</p>
        </section>
      ) : invite.status === 'activated' ? (
        <section className="mt-4 rounded-2xl bg-white p-6">
          <h1 className="text-[24px] font-extrabold">You are all set</h1>
          <p className="mt-2 text-[15px] text-[#5b6773]">Your account is linked to {invite.clinicName}.</p>
          <Link href="/portal" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-5 font-bold text-white">Open NeuroChiro</Link>
        </section>
      ) : (
        <section className="mt-4 grid gap-4 rounded-2xl bg-white p-6">
          <h1 className="text-[24px] font-extrabold leading-tight">{invite.firstName ? `${invite.firstName}, ` : ''}{invite.clinicName} invited you to NeuroChiro</h1>
          <p className="text-[15px] text-[#5b6773]">
            {invite.clinicName} uses NeuroChiro to share care resources with their patients. They gave us your name and email so we could invite you. Nothing is set up until you say yes, and it is free.
          </p>
          <ul className="grid gap-1 text-[14px] text-[#15202B]">
            <li>What your office shared: your name, email, and possibly your mobile number and ZIP code. No health records.</li>
            <li>What we do with it: send this invitation and up to two reminders. We never sell it.</li>
            <li>If you say no thanks, we delete it.</li>
          </ul>
          <InviteChoices
            consents={PATIENT_CONSENTS}
            initialChoice={choice === 'decline' || choice === 'stop' ? choice : null}
            consentRecorded={invite.consentRecorded}
            signedInEmail={invite.viewerEmail}
          />
          <p className="text-[13px] text-[#5b6773]">
            Read our <Link className="underline" href="/terms">Terms of Service</Link> and <Link className="underline" href="/privacy">Privacy Policy</Link>. NeuroChiro is operated by Aligned Ventures, LLC. NeuroChiro is not a healthcare provider.
          </p>
        </section>
      )}
    </main>
  )
}
