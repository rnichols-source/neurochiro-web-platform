'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Phone, Image as ImageIcon, Video, Star, Zap, BarChart3, Mail } from 'lucide-react';
import { DOCTOR_PRO_FEATURES_MINIMAL } from '@/lib/membership-value';
import { createClient } from '@/lib/supabase';
import { firstName } from '@/lib/portal/greeting';
import type { ApplicationGate } from '@/lib/applications/gate-kind';
import { DR_RAY_REVIEW_STEPS, DR_RAY_SIGN_OFF } from '@/lib/applications/next-steps';

function ReviewScreen({ title, body, steps, signOff, action }: { title: string; body?: string; steps?: readonly string[]; signOff?: string; action?: { href: string; label: string } }) {
  return (
    <div className="onboarding-gate min-h-dvh overflow-x-hidden bg-[#0F1A24] flex items-center justify-center px-6 py-12">
      <div className="max-w-lg w-full text-center">
        <h1 className="text-2xl font-bold text-white mb-3">{title}</h1>
        {body ? <p className="text-base text-white/70 leading-relaxed mb-6">{body}</p> : null}
        {steps ? (
          <ul className="mb-6 space-y-3 text-left text-base text-white/80">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ul>
        ) : null}
        {signOff ? <p className="mb-6 text-base font-bold text-white">{signOff}</p> : null}
        {action ? (
          <Link href={action.href} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-neuro-orange px-5 text-base font-bold text-white">
            {action.label}
          </Link>
        ) : null}
        <div className="mt-6">
          <button
          type="button"
          onClick={() => { createClient().auth.signOut().then(() => { window.location.href = '/'; }); }}
          className="w-full min-h-11 text-sm text-white/70"
        >
          Sign out
        </button>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingGate({
  needsCall,
  callStatus,
  doctorName,
  applicationGate,
  children,
}: {
  needsCall: boolean;
  callStatus: string;
  doctorName: string | null;
  applicationGate?: ApplicationGate | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const onApply = pathname === '/doctor/apply' || pathname.startsWith('/doctor/apply/');

  useEffect(() => {
    if (applicationGate !== 'finish' || onApply) return;
    window.location.replace('/doctor/apply');
  }, [applicationGate, onApply]);

  if ((applicationGate === 'finish' || applicationGate === 'needs_action') && onApply) return children;
  if (applicationGate === 'finish') return null;
  if (applicationGate === 'review') {
    return (
      <ReviewScreen
        title="Application under review"
        body="Your card is saved and you have not been charged. Your listing stays off the directory until you are approved."
        steps={DR_RAY_REVIEW_STEPS}
        signOff={DR_RAY_SIGN_OFF}
      />
    );
  }
  if (applicationGate === 'needs_action') {
    return (
      <ReviewScreen
        title="Update your card"
        body="The card didn't go through, so nothing was charged. Save a new card in your currency. After that, Dr. Ray reviews the application again. You're only charged once approved."
        action={{ href: '/doctor/apply?step=3&resume=1', label: 'Update your card' }}
      />
    );
  }
  if (applicationGate === 'declined') {
    return (
      <ReviewScreen
        title="Application closed"
        body="This application was not approved. The card was not charged, and the saved card was removed. Reply to the email if you think this was a mistake."
      />
    );
  }

  if (!needsCall || pathname === '/doctor/onboarding') return children;

  const icons = [Phone, ImageIcon, Video, Star, Zap, BarChart3, Mail];
  const name = firstName(doctorName);
  void callStatus;

  return (
    <div className="onboarding-gate min-h-dvh bg-[#0F1A24] flex items-center justify-center px-6 py-12">
      <div className="max-w-lg w-full">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-neuro-orange/20 flex items-center justify-center mx-auto mb-6">
            <Video className="w-10 h-10 text-neuro-orange" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            {`Welcome${name && name !== 'there' ? `, Dr. ${name}` : ''}`}
          </h1>
          <p className="text-white/70 leading-relaxed mb-8">
            Your application is being reviewed. Once you are approved, you will get eight short onboarding videos in your portal, about 9 minutes in all, that walk you through everything.
          </p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 mb-6">
          <p className="text-neuro-orange text-sm font-bold mb-4">What you get every month</p>
          <div className="space-y-3">
            {DOCTOR_PRO_FEATURES_MINIMAL.map((text, index) => {
              const Icon = icons[index] || Zap;
              return (
                <div key={text} className="flex items-center gap-3">
                  <Icon className="w-4 h-4 text-neuro-orange shrink-0" />
                  <span className="text-sm text-white/80">{text}</span>
                </div>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          onClick={() => { createClient().auth.signOut().then(() => { window.location.href = '/'; }); }}
          className="w-full min-h-11 text-sm text-white/70"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
