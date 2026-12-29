import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/landing/Footer";
import { partnerNetworkCount } from "@/lib/partners/member-count";
import {
  PARTNER_CALL_CTA,
  PARTNER_CALL_URL,
  PARTNER_EXTRAS,
  PARTNER_HEADLINE,
  PARTNER_INCLUDES,
  PARTNER_INTRO,
  PARTNER_PACKAGE,
  PARTNER_PROTECT,
  PARTNER_SUBHEAD,
  PARTNER_TERMS,
  partnerNetworkLabel,
} from "@/lib/partners/offer";

export const metadata: Metadata = {
  title: "Partner with NeuroChiro | NeuroChiro",
  description: "One package for brands that want to reach nervous system chiropractors. NeuroChiro Partner is $500 a month, or $5,000 a year paid up front.",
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
      <main data-nc-partner-pricing="ready" className="mx-auto max-w-5xl px-5 pb-20 pt-28">
        <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">NeuroChiro partners</p>
        <h1 className="mt-2 text-4xl font-black text-neuro-navy md:text-5xl">{PARTNER_HEADLINE}</h1>
        <p className="mt-3 text-xl font-bold text-neuro-orange-ink md:text-2xl">{PARTNER_SUBHEAD}</p>

        <div className="mt-8 inline-flex flex-col rounded-3xl bg-neuro-navy px-6 py-5 text-white">
          <p className="text-4xl font-black text-neuro-orange">{networkCount}</p>
          <p className="mt-1 text-sm font-bold text-white/80">{partnerNetworkLabel(networkCount).replace(`${networkCount} `, "")}</p>
        </div>

        <p className="mt-6 max-w-3xl text-gray-600">{PARTNER_INTRO}</p>

        <article className="mt-10 rounded-3xl bg-white p-6 shadow-lg ring-4 ring-neuro-orange-ink md:p-8">
          <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">One package</p>
          <h2 className="mt-1 text-3xl font-black text-neuro-navy">{PARTNER_PACKAGE.name}</h2>
          <p className="mt-2 max-w-2xl text-gray-600">{PARTNER_PACKAGE.summary}</p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-neuro-cream p-5">
              <p className="text-4xl font-black text-neuro-orange-ink">
                {PARTNER_PACKAGE.monthlyPrice}
                <span className="text-sm font-bold text-gray-500">{PARTNER_PACKAGE.monthlyPer}</span>
              </p>
              <p className="mt-1 text-sm font-bold text-neuro-navy">{PARTNER_PACKAGE.monthlyNote}</p>
            </div>
            <div className="rounded-2xl bg-neuro-cream p-5">
              <p className="text-4xl font-black text-neuro-orange-ink">
                {PARTNER_PACKAGE.annualPrice}
                <span className="text-sm font-bold text-gray-500">{PARTNER_PACKAGE.annualPer}</span>
              </p>
              <p className="mt-1 text-sm font-bold text-neuro-navy">{PARTNER_PACKAGE.annualNote}</p>
            </div>
          </div>

          <p className="mt-8 text-xs font-black uppercase tracking-widest text-neuro-navy">What is included</p>
          <ul className="mt-4 space-y-3">
            {PARTNER_INCLUDES.map((item) => (
              <li key={item.detail} className="grid gap-1 rounded-2xl border border-black/5 p-4 sm:grid-cols-[10rem_1fr] sm:items-start">
                <span className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">{item.cadence}</span>
                <span className="text-sm text-gray-700">{item.detail}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 max-w-md">
            <CallButton primary />
          </div>
        </article>

        <section className="mt-10 rounded-3xl bg-white p-6 md:p-8">
          <h2 className="text-2xl font-black text-neuro-navy">Simple terms</h2>
          <ul className="mt-4 space-y-2 text-sm text-gray-700">
            {PARTNER_TERMS.map((item) => (
              <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{item}</span></li>
            ))}
          </ul>
        </section>

        <section id="optional-extras" className="mt-10 rounded-3xl bg-white p-6 md:p-8">
          <h2 className="text-2xl font-black text-neuro-navy">Optional extras, only if you want them</h2>
          <div className="mt-5 space-y-4 md:hidden">
            {PARTNER_EXTRAS.map((extra) => (
              <article key={extra.name} className="rounded-2xl border border-black/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-black text-neuro-navy">{extra.name}</h3>
                  <p className="shrink-0 font-black text-neuro-orange-ink">{extra.price}</p>
                </div>
                <p className="mt-2 text-sm text-gray-700">{extra.detail}</p>
              </article>
            ))}
          </div>
          <div className="mt-5 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/10 text-xs font-black uppercase tracking-widest text-gray-500">
                  <th className="py-3 pr-4">Extra</th>
                  <th className="py-3 pr-4">What it is</th>
                  <th className="py-3">Price</th>
                </tr>
              </thead>
              <tbody>
                {PARTNER_EXTRAS.map((extra) => (
                  <tr key={extra.name} className="border-b border-black/5 align-top">
                    <td className="py-4 pr-4 font-black text-neuro-navy">{extra.name}</td>
                    <td className="py-4 pr-4 text-gray-700">{extra.detail}</td>
                    <td className="py-4 font-black text-neuro-orange-ink">{extra.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
