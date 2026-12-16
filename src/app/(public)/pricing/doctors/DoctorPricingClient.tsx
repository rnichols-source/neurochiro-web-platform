"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { APPLICATION_COUNTRIES } from "@/lib/applications/countries";
import { applyHrefForCountry, currencyName, normalizeApplicationCountry, normalizeIso, pricingViewForCountry, splitPlanLabel } from "@/lib/applications/visitor-country";
import MembershipLadder from "./MembershipLadder";
import type { BillingCycle, DoctorPlanId } from "@/lib/membership-levels";

type Ready = Record<DoctorPlanId, Record<BillingCycle, boolean>>;

export default function DoctorPricing({
  checkoutReady,
  callUrl,
  memberFallback,
}: {
  checkoutReady: Ready;
  callUrl: string;
  memberFallback: { monthly: string; annual: string };
}) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [detected, setDetected] = useState<string | null | undefined>(undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const checkout = searchParams.get("checkout");
  const notice = checkout === "unavailable"
    ? "Checkout is not available right now. Book a call and we will help you join."
    : checkout === "canceled"
      ? "Checkout was canceled. You can choose a membership again, or book a call."
      : null;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const forced = normalizeIso(params.get("country"));
    const lookup: Promise<{ country?: string | null } | null> = forced
      ? Promise.resolve({ country: forced })
      : fetch("/api/visitor-country", { cache: "no-store" }).then((response) => (response.ok ? response.json() : null));
    lookup
      .then((data) => { if (!cancelled) setDetected(normalizeIso(data?.country)); })
      .catch(() => { if (!cancelled) setDetected(null); });
    return () => { cancelled = true; };
  }, []);

  const detectedListed = normalizeApplicationCountry(detected);
  const detectedAbroad = !!detected && detected !== "US";
  const shownCountry = chosen ?? detectedListed ?? (detectedAbroad ? "OTHER" : "US");
  const view = pricingViewForCountry(shownCountry);
  const local = view.mode === "local" || view.mode === "monthly-only";
  const usdAbroad = view.mode === "usd" && shownCountry !== "US";
  const showPicker = chosen !== null || (detected !== undefined && detected !== "US");
  const annualUnavailable = view.mode === "monthly-only" && billingCycle === "annual";
  const localLabel = billingCycle === "monthly" ? view.monthlyLabel : view.annualLabel;
  const localSplit = localLabel ? splitPlanLabel(localLabel) : null;
  const localName = `${currencyName(view.currency)} (${view.currency})`;
  const applyHref = chosen !== null || detectedAbroad ? applyHrefForCountry(shownCountry) : "/get-started?source=pricing_member";

  return (
    <div className="mx-auto max-w-6xl">
      {notice ? (
        <p className="mb-6 rounded-2xl bg-white px-4 py-3 text-center text-sm font-bold text-neuro-navy" role="status">
          {notice}{" "}
          <a className="text-neuro-orange underline underline-offset-2" href={callUrl}>Book a call</a>
        </p>
      ) : null}

      {showPicker ? (
        <label className="mb-8 flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-neuro-navy" data-testid="pricing-country-picker">
          Prices for
          <select
            value={shownCountry}
            onChange={(event) => setChosen(event.target.value)}
            className="min-h-11 rounded-xl border border-gray-200 bg-white px-3 py-2 text-base font-bold text-neuro-navy"
          >
            {APPLICATION_COUNTRIES.map((item) => (
              <option key={item.code} value={item.code}>{item.name}</option>
            ))}
          </select>
        </label>
      ) : null}

      {local ? (
        <div className="mx-auto max-w-3xl">
          <div className="relative overflow-hidden rounded-3xl border-2 border-neuro-orange bg-white p-8 shadow-2xl shadow-neuro-orange/10 md:p-10">
            <div className="mb-6 text-center">
              <h2 className="font-heading text-3xl font-black text-neuro-navy">Membership where you practice</h2>
              <p className="mt-2 text-sm text-gray-500">Your local Member price is below. Growth and Done For You are set up on a call.</p>
            </div>
            {annualUnavailable || !localSplit ? (
              <p className="text-center text-lg font-black text-neuro-navy" data-testid="local-price">
                Annual billing is not available in {view.currency}. Monthly is {view.monthlyLabel}.
              </p>
            ) : (
              <div className="text-center text-6xl font-black text-neuro-navy" data-testid="local-price">
                {localSplit.amount}<span className="text-lg font-bold text-gray-400">/{localSplit.unit}</span>
              </div>
            )}
            <p className="mt-1 text-center text-sm font-bold text-neuro-orange">
              {annualUnavailable ? `Per office. Prices in ${localName}.` : `${localLabel}, per office. Prices in ${localName}.`}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href={applyHref} className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-neuro-orange px-4 text-sm font-black uppercase tracking-wider text-white">
                Get started <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <a href={callUrl} className="flex min-h-11 flex-1 items-center justify-center rounded-xl border-2 border-neuro-navy px-4 text-sm font-black uppercase tracking-wider text-neuro-navy">
                Book a call
              </a>
            </div>
            <button type="button" onClick={() => setChosen("US")} className="mt-4 min-h-11 w-full text-sm font-bold text-gray-500 underline underline-offset-2">
              See US memberships
            </button>
          </div>
          <div className="mt-4 flex items-center justify-center gap-4">
            <span className={`text-sm font-bold ${billingCycle === "monthly" ? "text-neuro-navy" : "text-gray-400"}`}>Monthly</span>
            <button
              type="button"
              onClick={() => setBillingCycle(billingCycle === "monthly" ? "annual" : "monthly")}
              className="relative h-7 w-14 rounded-full bg-neuro-navy"
              aria-label="Toggle annual billing"
            >
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white ${billingCycle === "annual" ? "left-8" : "left-1"}`} />
            </button>
            <span className={`text-sm font-bold ${billingCycle === "annual" ? "text-neuro-navy" : "text-gray-400"}`}>Annual</span>
          </div>
        </div>
      ) : (
        <>
          <MembershipLadder
            ready={checkoutReady}
            callUrl={callUrl}
            memberFallback={memberFallback}
            usdNote={usdAbroad ? "Prices in USD (US dollars) for your country." : null}
          />
          {chosen === "US" && detectedAbroad && normalizeApplicationCountry(detected) && pricingViewForCountry(detected).mode !== "usd" ? (
            <button type="button" onClick={() => setChosen(null)} className="mt-6 min-h-11 w-full text-sm font-bold text-gray-500 underline underline-offset-2">
              See local pricing
            </button>
          ) : null}
        </>
      )}

      <p className="mt-8 text-center text-xs text-gray-500" data-testid="country-pricing-links">
        Local pricing for{" "}
        <Link href="/uk" className="font-bold underline underline-offset-2">the United Kingdom</Link>,{" "}
        <Link href="/au" className="font-bold underline underline-offset-2">Australia</Link> and{" "}
        <Link href="/ca" className="font-bold underline underline-offset-2">Canada</Link>
      </p>
    </div>
  );
}
