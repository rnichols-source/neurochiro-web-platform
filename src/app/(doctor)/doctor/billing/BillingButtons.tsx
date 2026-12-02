'use client';

import { useState } from 'react';
import { activeUsdDoctorPlan } from '@/lib/pricing';
import { agreementPagePath } from '@/lib/membership-agreement/links';

export function ManageBillingButton() {
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');
  return (
    <div>
    <button
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        try {
          const res = await fetch('/api/stripe/create-portal-session', { method: 'POST' });
          const data = await res.json();
          if (data.url) window.location.href = data.url;
          else setNote(data.error || 'The billing page did not open. Try again. That page is where you update the card and open receipts.');
        } catch {
          setNote('The billing page did not open. Try again in a minute.');
        } finally {
          setLoading(false);
        }
      }}
      className="min-h-11 w-full px-4 rounded-lg bg-portal-ink text-white text-sm font-bold sm:w-auto"
    >
      {loading ? 'Opening…' : 'Update card and receipts'}
    </button>
    {note ? <p className="mt-2 text-sm text-portal-ink" role="alert">{note}</p> : <p className="mt-2 text-sm text-portal-ink-2">Opens Stripe, where you update the card and open receipts.</p>}
    </div>
  );
}

export function ActivateProButtons() {
  // New members sign the membership agreement first. That page opens Stripe checkout after signing.
  const newMember = activeUsdDoctorPlan();
  return (
    <div className="flex flex-col gap-3 max-w-xs">
      <a href={agreementPagePath('monthly', 'billing')} className="min-h-11 px-4 rounded-lg bg-portal-accent text-white text-sm font-bold inline-flex items-center justify-center">
        {`Activate Pro, ${newMember.perMonth}, 6-month commitment`}
      </a>
      <a href={agreementPagePath('annual', 'billing')} className="min-h-11 px-4 rounded-lg border border-portal-border text-sm font-bold inline-flex items-center justify-center">
        Annual, {newMember.perYear}
      </a>
    </div>
  );
}
