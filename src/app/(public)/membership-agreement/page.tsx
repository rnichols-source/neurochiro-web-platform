import type { Metadata } from 'next'
import { AgreementText } from '@/components/membership-agreement/AgreementSigner'
import { PrintButton } from '@/components/membership-agreement/PrintButton'
import { AGREEMENT_NOTICE_EMAIL, AGREEMENT_TITLE, AGREEMENT_VERSION } from '@/lib/membership-agreement/text'

export const metadata: Metadata = {
  title: 'Membership agreement | NeuroChiro',
  description: 'The NeuroChiro Membership Agreement: Member, Growth, and Done For You, the 6-month commitment on monthly plans, cancellation, and electronic signature.',
  alternates: { canonical: 'https://neurochiro.co/membership-agreement' },
}

/**
 * Public, read-only copy of the agreement. Stripe Checkout links here at payment.
 * Members sign from the personal link in their welcome email (/agreement/sign/<token>), not from this page.
 */
export default function MembershipAgreementPage() {
  return (
    <main className="nc-agreement-print min-h-dvh bg-neuro-cream px-4 pb-16 pt-28">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="space-y-2">
          <h1 className="font-heading text-3xl font-black text-neuro-navy">{AGREEMENT_TITLE}</h1>
          <p className="text-base text-neuro-navy/80">
            Version {AGREEMENT_VERSION}. The monthly plan has a 6-month minimum commitment, then it goes month to month. The annual plan is paid up front for 12 months and renews each year.
          </p>
          <p className="text-base text-neuro-navy/80 print:hidden">
            When you pay, you accept these terms. After you pay, we email you a personal link to fill in and sign this agreement online. It takes about two minutes, and a signed copy is emailed to you.
          </p>
          <div className="flex flex-wrap gap-3 print:hidden">
            <PrintButton />
          </div>
        </header>
        <AgreementText />
        <p className="text-sm text-neuro-navy/70 print:hidden">
          Questions before you join? Email {AGREEMENT_NOTICE_EMAIL}.
        </p>
      </div>
    </main>
  )
}
