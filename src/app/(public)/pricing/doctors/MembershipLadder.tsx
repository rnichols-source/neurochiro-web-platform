"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { startUpgradeCheckout } from "./actions";
import { formatLocalAmount, localTierAmount, localTierLabel, type DoctorCurrency } from "@/lib/applications/prices";
import {
  COMPARISON_ROWS,
  DONE_FOR_YOU_NOTES,
  DOCTOR_MEMBERSHIP_PRICES,
  EXTRA_OFFICE_MONTHLY,
  GROWTH_BRAND_KIT,
  GROWTH_BRAND_KIT_NOTE,
  PLAN_CARDS,
  formatPlanMoney,
  type BillingCycle,
  type PlanCard,
  type UpgradePlanId,
} from "@/lib/membership-levels";

type Ready = Record<"member" | UpgradePlanId, Record<BillingCycle, boolean>>;

function priceFor(card: PlanCard, cycle: BillingCycle, currency: DoctorCurrency): { amount: string; note: string } {
  if (currency !== "USD") {
    const label = localTierLabel(currency, card.id, cycle);
    const amount = label?.replace(/\s+per\s+(month|year)$/, "") || "";
    if (cycle === "monthly") return { amount, note: "per month" };
    const monthly = localTierAmount(currency, card.id, "monthly") || 0;
    return { amount, note: `per year, or ${formatLocalAmount(Math.round((monthly * 10) / 12), currency)} a month` };
  }
  const price = DOCTOR_MEMBERSHIP_PRICES[card.id];
  if (cycle === "monthly") {
    return {
      amount: formatPlanMoney(price.monthly),
      note: "per month",
    };
  }
  return {
    amount: formatPlanMoney(price.annual),
    note: `per year, or ${formatPlanMoney(Math.round(price.annual / 12))} a month`,
  };
}

function PlanButton({
  card,
  cycle,
  ready,
  callUrl,
  memberFallback,
  currency,
  applyHref,
}: {
  card: PlanCard;
  cycle: BillingCycle;
  ready: Ready;
  callUrl: string;
  memberFallback: { monthly: string; annual: string };
  currency: DoctorCurrency;
  applyHref: string;
}) {
  if (card.id === "member" && !ready.member[cycle]) {
    const href = currency === "USD" ? (memberFallback[cycle] || "/get-started?source=pricing_member") : applyHref;
    return (
      <a
        href={href}
        className="flex min-h-11 w-full items-center justify-center rounded-xl bg-neuro-orange px-4 text-center text-sm font-black uppercase tracking-wider text-white shadow-lg shadow-neuro-orange/20 hover:bg-neuro-orange/90"
      >
        Start as a Member
      </a>
    );
  }
  const plan = card.id;
  if (!ready[plan][cycle]) {
    return (
      <a
        href={callUrl}
        className="flex min-h-11 w-full items-center justify-center rounded-xl border-2 border-neuro-navy px-4 text-center text-sm font-black uppercase tracking-wider text-neuro-navy hover:bg-neuro-navy hover:text-white"
      >
        Book a call
      </a>
    );
  }
  return (
    <form action={startUpgradeCheckout}>
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="billing" value={cycle} />
      {currency === "USD" ? null : <input type="hidden" name="currency" value={currency} />}
      <button
        type="submit"
        className={`flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-center text-sm font-black uppercase tracking-wider text-white ${plan === "member" ? "bg-neuro-orange shadow-lg shadow-neuro-orange/20 hover:bg-neuro-orange/90" : "bg-neuro-navy hover:bg-neuro-navy/90"}`}
      >
        {plan === "member" ? "Start as a Member" : plan === "growth" ? "Join Growth" : "Join Done For You"}
      </button>
    </form>
  );
}

export default function MembershipLadder({
  ready,
  callUrl,
  memberFallback,
  usdNote,
  currency = "USD",
  applyHref = "/get-started?source=pricing_member",
}: {
  ready: Ready;
  callUrl: string;
  memberFallback: { monthly: string; annual: string };
  usdNote?: string | null;
  currency?: DoctorCurrency;
  applyHref?: string;
}) {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");

  return (
    <div data-testid="membership-tiers">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <p className="text-xs font-black uppercase tracking-[0.25em] text-neuro-orange">Doctor membership</p>
        <h2 className="mt-3 font-heading text-4xl font-black tracking-tight text-neuro-navy md:text-5xl">
          Get found. Grow it yourself. Or let us do it for you.
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-gray-600">
          NeuroChiro is an active community on neurochiro.co. Dr. Ray personally promotes each doctor. Member is where every new doctor starts.
        </p>
        {usdNote ? <p className="mt-3 text-sm font-bold text-neuro-navy">{usdNote}</p> : null}
      </div>

      <div className="mb-8 flex items-center justify-center gap-3">
        <span className={`text-sm font-bold ${cycle === "monthly" ? "text-neuro-navy" : "text-gray-400"}`}>Monthly</span>
        <button
          type="button"
          aria-label={cycle === "monthly" ? "Show annual prices" : "Show monthly prices"}
          onClick={() => setCycle(cycle === "monthly" ? "annual" : "monthly")}
          className="relative h-7 w-14 rounded-full bg-neuro-navy"
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm ${cycle === "annual" ? "left-8" : "left-1"}`} />
        </button>
        <span className={`text-sm font-bold ${cycle === "annual" ? "text-neuro-navy" : "text-gray-400"}`}>
          Annual <span className="text-xs text-neuro-orange">two months free</span>
        </span>
      </div>
      <p className="mb-8 text-center text-sm text-gray-500">
        Monthly plans have a 6-month commitment, then month to month. Annual is paid for the year.
      </p>

      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
        {PLAN_CARDS.map((card) => {
          const price = priceFor(card, cycle, currency);
          const primary = card.id === "member";
          return (
            <article
              key={card.id}
              data-testid={`tier-${card.id}`}
              className={`flex flex-col rounded-3xl bg-white p-6 md:p-7 ${
                primary ? "border-2 border-neuro-orange shadow-2xl shadow-neuro-orange/10" : "border border-gray-200"
              }`}
            >
              <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${primary ? "text-neuro-orange" : "text-gray-400"}`}>
                {card.eyebrow}
              </p>
              <h3 className="mt-2 font-heading text-2xl font-black text-neuro-navy">{card.name}</h3>
              <p className="mt-1 text-sm font-bold text-neuro-navy">{card.summary}</p>
              <p className="mt-4 font-heading text-5xl font-black text-neuro-navy">
                {price.amount}
                <span className="ml-1 text-base font-bold text-gray-400">{price.note}</span>
              </p>
              <p className="mt-4 text-sm leading-relaxed text-gray-600">{card.who}</p>
              <ul className="mt-5 flex-1 space-y-3">
                {card.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-gray-700">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100">
                      <Check className="h-3 w-3 text-green-700" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <PlanButton card={card} cycle={cycle} ready={ready} callUrl={callUrl} memberFallback={memberFallback} currency={currency} applyHref={applyHref} />
              </div>
            </article>
          );
        })}
      </div>

      <section className="mt-14">
        <h3 className="text-center font-heading text-2xl font-black text-neuro-navy">Compare the three</h3>
        <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-gray-200 bg-white md:block">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-neuro-navy text-white">
                <th className="px-4 py-3 font-bold">Included</th>
                <th className="px-4 py-3 font-bold">Member</th>
                <th className="px-4 py-3 font-bold">Growth</th>
                <th className="px-4 py-3 font-bold">Done For You</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label} className="border-b border-gray-100 last:border-0">
                  <th className="px-4 py-3 font-bold text-neuro-navy">{row.label}</th>
                  <td className="px-4 py-3 text-gray-700">{row.member}</td>
                  <td className="px-4 py-3 text-gray-700">{row.growth}</td>
                  <td className="px-4 py-3 text-gray-700">{row.doneForYou}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 space-y-3 md:hidden">
          {COMPARISON_ROWS.map((row) => (
            <div key={row.label} className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="font-bold text-neuro-navy">{row.label}</p>
              <p className="mt-2 text-sm text-gray-700"><span className="font-bold">Member: </span>{row.member}</p>
              <p className="mt-1 text-sm text-gray-700"><span className="font-bold">Growth: </span>{row.growth}</p>
              <p className="mt-1 text-sm text-gray-700"><span className="font-bold">Done For You: </span>{row.doneForYou}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 md:p-8">
          <h3 className="font-heading text-xl font-black text-neuro-navy">Growth brand kit</h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">{GROWTH_BRAND_KIT_NOTE}</p>
          <ul className="mt-4 space-y-2">
            {GROWTH_BRAND_KIT.map((item) => (
              <li key={item} className="text-sm leading-relaxed text-gray-700">• {item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-neuro-navy p-6 text-white md:p-8">
          <h3 className="font-heading text-xl font-black">Done For You, in practice</h3>
          <ul className="mt-4 space-y-3">
            {DONE_FOR_YOU_NOTES.map((item) => (
              <li key={item} className="text-sm leading-relaxed text-white/80">{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-white/70">
            Growth and Done For You offices can also opt in to meet students through ChiroMatch.
          </p>
        </div>
      </section>

      <section className="mt-12 rounded-3xl border border-gray-200 bg-white p-6 md:p-8">
        <h3 className="font-heading text-xl font-black text-neuro-navy">Also good to know</h3>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed text-gray-700">
          {currency === "USD" ? <li>Each additional office is {formatPlanMoney(EXTRA_OFFICE_MONTHLY.listing)} a month. Growth adds {formatPlanMoney(EXTRA_OFFICE_MONTHLY.growthPosts)} a month if that office gets its own posts. Done For You adds {formatPlanMoney(EXTRA_OFFICE_MONTHLY.doneForYouSocial)} a month if we run that office&apos;s social.</li> : null}
          <li>Seminars: Member pricing where hosts offer it. Growth and Done For You get priority seats where hosts offer them.</li>
          <li>Students stay on their own $33 a month membership. This page is for doctors.</li>
          <li>Doctors who already pay keep their current price. Joining or upgrading is for a new choice, not a change to someone else&apos;s bill.</li>
          <li>
            Questions first? <a className="font-bold text-neuro-orange" href={callUrl}>Book a call</a> with Dr. Ray.
            {" "}Or read the <Link className="font-bold text-neuro-orange" href="/membership-agreement">membership agreement</Link>.
          </li>
        </ul>
      </section>
    </div>
  );
}
