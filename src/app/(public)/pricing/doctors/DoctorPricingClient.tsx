"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { APPLICATION_COUNTRIES } from "@/lib/applications/countries";
import { applyHrefForCountry, currencyName, normalizeApplicationCountry, normalizeIso, pricingViewForCountry } from "@/lib/applications/visitor-country";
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

      <MembershipLadder
        ready={checkoutReady}
        callUrl={callUrl}
        memberFallback={memberFallback}
        currency={view.currency}
        applyHref={applyHref}
        usdNote={local ? `Prices in ${localName}.` : usdAbroad ? "Prices in USD (US dollars) for your country." : null}
      />
      {local ? (
        <button type="button" onClick={() => setChosen("US")} className="mt-6 min-h-11 w-full text-sm font-bold text-gray-500 underline underline-offset-2">
          See US memberships
        </button>
      ) : chosen === "US" && detectedAbroad && normalizeApplicationCountry(detected) && pricingViewForCountry(detected).mode !== "usd" ? (
        <button type="button" onClick={() => setChosen(null)} className="mt-6 min-h-11 w-full text-sm font-bold text-gray-500 underline underline-offset-2">
          See local pricing
        </button>
      ) : null}

      <p className="mt-8 text-center text-xs text-gray-500" data-testid="country-pricing-links">
        Local pricing for{" "}
        <Link href="/uk" className="font-bold underline underline-offset-2">the United Kingdom</Link>,{" "}
        <Link href="/au" className="font-bold underline underline-offset-2">Australia</Link> and{" "}
        <Link href="/ca" className="font-bold underline underline-offset-2">Canada</Link>
      </p>
    </div>
  );
}
