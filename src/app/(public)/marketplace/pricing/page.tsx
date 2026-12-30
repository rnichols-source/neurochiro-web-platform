import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/landing/Footer";
import { partnerNetworkCount } from "@/lib/partners/member-count";
import {
  PARTNER_CALL_CTA,
  PARTNER_CALL_URL,
  PARTNER_HEADLINE,
  PARTNER_INTRO,
  PARTNER_PROTECT,
  PARTNER_SUBHEAD,
  PARTNER_TERMS,
  PARTNER_TIERS,
  partnerLockNote,
  partnerNetworkLabel,
} from "@/lib/partners/offer";

export const metadata: Metadata = {
  title: "Partner with NeuroChiro | NeuroChiro",
  description: "Three partner plans for brands that want to reach nervous system chiropractors. Portal Partner starts at $250 a month. Growth Partner is $750 a month. Category Owner is $20,000 a year.",
  alternates: { canonical: "https://www.neurochiro.co/marketplace/pricing" },
};

function CallButton({ primary, label = PARTNER_CALL_CTA }: { primary?: boolean; label?: string }) {
  return (
    <a
      href={PARTNER_CALL_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 py-3 text-center text-sm font-bold ${
        primary ? "bg-neuro-orange-ink text-white" : "bg-neuro-navy text-white"
      }`}
    >
      {label}
    </a>
  );
}

export default async function MarketplacePricingPage() {
  const networkCount = await partnerNetworkCount();

  return (
    <div className="min-h-dvh bg-neuro-cream">
      <main data-nc-partner-pricing="ready" className="mx-auto max-w-6xl px-5 pb-20 pt-28">
        <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">NeuroChiro partners</p>
        <h1 className="mt-2 text-4xl font-black text-neuro-navy md:text-5xl">{PARTNER_HEADLINE}</h1>
        <p className="mt-3 text-xl font-bold text-neuro-orange-ink md:text-2xl">{PARTNER_SUBHEAD}</p>

        <div className="mt-8 inline-flex flex-col rounded-3xl bg-neuro-navy px-6 py-5 text-white">
          <p className="text-4xl font-black text-neuro-orange">{networkCount}</p>
          <p className="mt-1 text-sm font-bold text-white/80">{partnerNetworkLabel(networkCount).replace(`${networkCount} `, "")}</p>
        </div>

        <p className="mt-6 max-w-3xl text-gray-600">{PARTNER_INTRO}</p>
        <p className="mt-3 max-w-3xl text-sm font-bold text-neuro-navy">{partnerLockNote(networkCount)}</p>

        <section className="mt-10 grid gap-6 lg:grid-cols-3" aria-label="Partner plans">
          {PARTNER_TIERS.map((tier) => (
            <article
              key={tier.key}
              id={tier.key}
              className={`flex flex-col rounded-3xl bg-white p-6 ${tier.recommended ? "shadow-lg ring-4 ring-neuro-orange-ink" : "border border-black/5"}`}
            >
              <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">
                {tier.recommended ? "Main plan" : tier.key === "category-owner" ? "Own your lane" : "Always on"}
              </p>
              <h2 className="mt-1 text-2xl font-black text-neuro-navy">{tier.name}</h2>
              <p className="mt-2 text-sm text-gray-600">{tier.bestFor}</p>

              <div className="mt-5 rounded-2xl bg-neuro-cream p-4">
                {tier.key === "category-owner" ? (
                  <>
                    <p className="text-3xl font-black text-neuro-orange-ink">
                      {tier.annualPrice}
                      <span className="text-sm font-bold text-gray-500">{tier.annualPer}</span>
                    </p>
                    <p className="mt-1 text-sm font-bold text-neuro-navy">{tier.monthlyPrice} a month, paid annually</p>
                  </>
                ) : (
                  <>
                    <p className="text-3xl font-black text-neuro-orange-ink">
                      {tier.monthlyPrice}
                      <span className="text-sm font-bold text-gray-500">{tier.monthlyPer}</span>
                    </p>
                    <p className="mt-1 text-sm font-bold text-neuro-navy">{tier.monthlyNote}</p>
                    <p className="mt-3 text-2xl font-black text-neuro-orange-ink">
                      {tier.annualPrice}
                      <span className="text-sm font-bold text-gray-500">{tier.annualPer}</span>
                    </p>
                    <p className="mt-1 text-sm font-bold text-neuro-navy">{tier.annualNote}</p>
                  </>
                )}
              </div>

              <p className="mt-6 text-xs font-black uppercase tracking-widest text-neuro-navy">What is included</p>
              {tier.includesLead ? <p className="mt-3 text-sm font-bold text-neuro-navy">{tier.includesLead}</p> : null}
              <ul className="mt-3 flex-1 space-y-2 text-sm text-gray-700">
                {tier.includes.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden className="font-black text-neuro-orange-ink">+</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <ul className="mt-5 space-y-1 text-xs text-gray-600">
                {tier.terms.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <div className="mt-6">
                <CallButton primary={tier.recommended} />
              </div>
            </article>
          ))}
        </section>

        <section className="mt-10 rounded-3xl bg-white p-6 md:p-8">
          <h2 className="text-2xl font-black text-neuro-navy">Simple terms</h2>
          <ul className="mt-4 space-y-2 text-sm text-gray-700">
            {PARTNER_TERMS.map((item) => (
              <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{item}</span></li>
            ))}
          </ul>
        </section>

        <section className="mt-10 rounded-3xl bg-white p-6 md:p-8">
          <h2 className="text-2xl font-black text-neuro-navy">What we protect</h2>
          <p className="mt-3 text-sm text-gray-700">{PARTNER_PROTECT}</p>
        </section>

        <section className="mt-10 rounded-3xl bg-neuro-navy p-6 text-white md:p-8">
          <h2 className="text-2xl font-black">Let&apos;s talk</h2>
          <p className="mt-2 text-white/80">Ask Dr. Ray for a 15-minute partnership call.</p>
          <p className="mt-1 text-sm text-white/60">neurochiro.co</p>
          <div className="mt-5 max-w-md">
            <CallButton primary />
          </div>
          <p className="mt-4 text-sm text-white/70">
            Prefer to send a note first?{" "}
            <Link href="/marketplace/apply" className="font-bold text-[#F4A86F] underline">Apply as a partner</Link>
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
