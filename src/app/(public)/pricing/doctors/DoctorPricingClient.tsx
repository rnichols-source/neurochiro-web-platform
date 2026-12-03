"use client";

import { useEffect, useState } from "react";
import { Check, ArrowRight, Shield, Users, BarChart3, MessageSquare, Briefcase, Star, Zap } from "lucide-react";
import Link from "next/link";
import type { UsdDoctorPlan } from "@/lib/pricing";
import { aboutSavings, membershipPriceLine } from "@/lib/membership-agreement/commitment";
import { currencyForCountry, knownPlanLabel } from "@/lib/applications/prices";
import { applyHrefForCountry, hasLocalPrice, normalizeApplicationCountry, splitPlanLabel } from "@/lib/applications/visitor-country";

export default function DoctorPricing({ plan }: { plan: UsdDoctorPlan }) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");

  // Country with a printed local price (GB, AU, CA) from the server's geo header. Null shows US pricing, so US visitors never see a flicker.
  const [localCountry, setLocalCountry] = useState<string | null>(null);
  const [showUs, setShowUs] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/visitor-country", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { country?: string | null } | null) => {
        const code = normalizeApplicationCountry(data?.country);
        if (!cancelled && code && hasLocalPrice(code)) setLocalCountry(code);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const local = localCountry && !showUs ? localCountry : null;
  const localCurrency = local ? currencyForCountry(local) : null;
  const localMonthly = localCurrency ? knownPlanLabel(localCurrency, "monthly") : "";
  const localAnnual = localCurrency ? knownPlanLabel(localCurrency, "annual") : "";
  const localSplit = splitPlanLabel(billingCycle === "monthly" ? localMonthly : localAnnual);
  const applyHref = localCountry ? applyHrefForCountry(showUs ? "US" : localCountry) : "/get-started";

  const price = billingCycle === "monthly" ? String(plan.monthly) : String(plan.annualPerMonth);
  const period = billingCycle === "monthly" ? "/mo" : "/mo (billed annually)";
  const annualTotal = plan.perYear;

  const features = [
    { text: "Personal onboarding call with Dr. Ray", icon: Users },
    { text: "Network profile with SEO driving patients to you", icon: Star },
    { text: "Patient leads forwarded directly to you", icon: MessageSquare },
    { text: "Featured on The Weekly Adjustment (live every Thursday 8 PM)", icon: Zap },
    { text: "Spotlight interview on YouTube + short-form video clips for your social", icon: Star },
    { text: "Content rotation: your clips and graphics promoted to our audience", icon: BarChart3 },
    { text: "Monthly growth report with views, leads, and city ranking", icon: BarChart3 },
    { text: "Full practice tools (analytics, messaging, jobs, ChiroMatch, seminars)", icon: Briefcase },
    { text: "Verified nervous system chiropractor badge", icon: Shield },
  ];

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-heading font-black text-neuro-navy uppercase tracking-tight">
          We Promote Your <span className="text-neuro-orange">Practice.</span>
        </h1>
        <p className="text-gray-500 mt-3 max-w-lg mx-auto">
          The only network for nervous system chiropractors. One plan. Everything included.
        </p>
      </div>

      {/* Billing toggle */}
      <div className="flex items-center justify-center gap-4 mb-8">
        <span className={`text-sm font-bold ${billingCycle === "monthly" ? "text-neuro-navy" : "text-gray-400"}`}>Monthly</span>
        <button
          onClick={() => setBillingCycle(billingCycle === "monthly" ? "annual" : "monthly")}
          className="relative w-14 h-7 bg-neuro-navy rounded-full transition-all"
        >
          <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all shadow-sm ${billingCycle === "annual" ? "left-8" : "left-1"}`} />
        </button>
        <span className={`text-sm font-bold ${billingCycle === "annual" ? "text-neuro-navy" : "text-gray-400"}`}>
          Annual {local ? null : <span className="text-neuro-orange text-xs">(save {aboutSavings(plan.monthly, plan.annual)})</span>}
        </span>
      </div>

      {/* Single pricing card */}
      <div className="bg-white rounded-3xl border-2 border-neuro-orange shadow-2xl shadow-neuro-orange/10 p-10 relative overflow-hidden">
        <span className="absolute -top-0 left-1/2 -translate-x-1/2 px-5 py-1.5 bg-neuro-orange text-white text-[10px] font-black uppercase tracking-widest rounded-b-xl">
          NeuroChiro Pro
        </span>

        {/* Price */}
        <div className="text-center mt-4 mb-8">
          {local && localSplit ? (
            <>
              <div className="text-6xl font-black text-neuro-navy" data-testid="local-price">{localSplit.amount}<span className="text-lg font-bold text-gray-400">/{localSplit.unit}</span></div>
              <p className="text-sm text-neuro-orange font-bold mt-1">
                {billingCycle === "monthly" ? localMonthly : localAnnual}, per office. Prices in {localCurrency}.
              </p>
              <button type="button" onClick={() => setShowUs(true)} className="mt-2 min-h-11 text-sm font-bold text-gray-500 underline underline-offset-2">
                See US pricing
              </button>
            </>
          ) : (
            <>
          <div className="text-6xl font-black text-neuro-navy" data-testid="us-price">${price}<span className="text-lg font-bold text-gray-400">{period}</span></div>
          {localCountry && showUs && (
            <button type="button" onClick={() => setShowUs(false)} className="mt-2 min-h-11 text-sm font-bold text-gray-500 underline underline-offset-2">
              See local pricing
            </button>
          )}
          {billingCycle === "monthly" && (
            <p className="text-sm text-neuro-orange font-bold mt-1">{plan.perMonth}, 6-month commitment, then month to month.</p>
          )}
          {billingCycle === "annual" && (
            <p className="text-sm text-neuro-orange font-bold mt-1">{annualTotal} billed annually. Save {aboutSavings(plan.monthly, plan.annual)}.</p>
          )}
            </>
          )}
          <p className="text-xs text-gray-500 mt-3" data-testid="country-pricing-links">
            Pricing for{" "}
            <Link href="/uk" className="font-bold underline underline-offset-2">the United Kingdom</Link>,{" "}
            <Link href="/au" className="font-bold underline underline-offset-2">Australia</Link> and{" "}
            <Link href="/ca" className="font-bold underline underline-offset-2">Canada</Link>
          </p>
        </div>

        {/* Features */}
        <div className="space-y-4 mb-8">
          {features.map((f, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3 text-green-600" />
              </div>
              <span className="text-sm text-gray-700 leading-relaxed">{f.text}</span>
            </div>
          ))}
        </div>

        {/* CTA */}
        <Link
          href={applyHref}
          className="w-full py-4 bg-neuro-orange text-white font-black rounded-xl text-center text-sm uppercase tracking-wider hover:bg-neuro-orange/90 shadow-lg shadow-neuro-orange/20 transition-all flex items-center justify-center gap-2 block"
        >
          Get Started <ArrowRight className="w-4 h-4" />
        </Link>
        {local ? null : <p className="text-center text-xs text-gray-400 mt-3">{membershipPriceLine(plan)}</p>}
      </div>

      {/* Social proof */}
      <div className="text-center mt-8 space-y-2">
        <p className="text-sm text-gray-500 font-bold">Join 115+ nervous system chiropractors across 30+ states</p>
        <p className="text-xs text-gray-400">Founding members are locked at their original price with full access forever.</p>
      </div>

      {/* One-liner value prop */}
      <div className="mt-12 bg-neuro-navy rounded-2xl p-8 text-center">
        <p className="text-white text-lg font-bold leading-relaxed">
          &ldquo;One new patient from the network pays for <span className="text-neuro-orange">an entire year</span> of NeuroChiro Pro.&rdquo;
        </p>
        <p className="text-white/50 text-sm mt-2">The average new patient is worth $2,000-5,000. NeuroChiro Pro is {plan.perMonth}.</p>
      </div>

      {/* FAQ */}
      <div className="mt-12 mb-8">
        <h2 className="text-2xl font-heading font-black text-neuro-navy text-center mb-6">Common Questions</h2>
        <div className="space-y-4">
          {[
            { q: "How does billing work?", a: `Monthly is ${plan.perMonth} with a 6-month commitment, then month to month. Annual is ${plan.perYear}, paid up front, which saves ${aboutSavings(plan.monthly, plan.annual)}. Checkout links the membership agreement, and after you pay you sign it online from the link in your welcome email. A signed copy is emailed to you.` },
            { q: "Can I cancel?", a: "Yes. Monthly members can cancel any time after their first 6 months, from the dashboard or by email. Annual members can cancel any time before renewal. There is no extra cancellation fee. If you cancel, your profile goes to an unclaimed state with masked contact info." },
            { q: "What's the difference between NeuroChiro and NeurOS?", a: "NeuroChiro is the network. It gets you found by patients. NeurOS is a separate practice operating system (care plans, P&L, KPIs) at neuros.co. They're different products." },
            { q: "I'm already listed. Do I need to pay?", a: "If you have a claimed profile, you're already on a plan. Check your dashboard for your current status. Founding members keep their locked price forever." },
            { q: "How do patients find me?", a: "Through the NeuroChiro network (search by city), our audience on Instagram, SEO city pages, Google Ads, and the Spotlight interview series. We actively drive patient traffic to doctor profiles." },
          ].map((faq, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="font-bold text-neuro-navy text-sm">{faq.q}</h3>
              <p className="text-gray-500 text-sm mt-2 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
