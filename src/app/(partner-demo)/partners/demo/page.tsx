import Link from "next/link";
import Footer from "@/components/landing/Footer";
import DemoSiteChrome from "@/components/partner-demo/site-chrome";
import { ExampleBadge } from "@/components/partner-demo/demo-bar";
import { DEMO_TIERS, demoHref, PAGE_INFO, PLAN_NOTES, PORTAL_SECTIONS, talkTrack } from "@/lib/partner-demo/data";
import {
  PARTNER_CALL_CTA,
  PARTNER_CALL_URL,
  PARTNER_INTRO,
  PARTNER_PROTECT,
  PARTNER_SUBHEAD,
  PARTNER_TERMS,
  PARTNER_TIERS,
} from "@/lib/partners/offer";

const FLOW = [
  { step: "1", title: "Your partner page", body: "Inside the doctor portal. Doctors read about you, see your member perk, and tap I am interested.", href: demoHref("growth", "partner-page") },
  { step: "2", title: "Member portal", body: "Inside Member Discounts, paying members reveal your code. It is never on the public page.", href: demoHref("growth", "portal") },
  { step: "3", title: "Live Zoom demo", body: "Growth Partner and Category Owner show member doctors how the product works. The replay stays in Events.", href: demoHref("growth", "session") },
  { step: "4", title: "Doctor action", body: "Claim the perk, contact you, or buy through your tracking link.", href: demoHref("growth", "portal") },
];

export default function PartnerDemoHub() {
  return (
    <DemoSiteChrome>
      <div className="min-h-dvh bg-neuro-cream" data-demo-page="hub">
        <main className="mx-auto max-w-6xl px-5 pb-20 pt-28">
          <ExampleBadge />
          <p className="mt-3 text-xs font-black uppercase tracking-widest text-neuro-orange-ink">NeuroChiro partners · walkthrough</p>
          <h1 className="mt-2 text-4xl font-black text-neuro-navy md:text-5xl">See exactly what partners get</h1>
          <p className="mt-3 text-xl font-bold text-neuro-orange-ink md:text-2xl">{PARTNER_SUBHEAD}</p>
          <p className="mt-4 max-w-2xl text-gray-600">
            {PARTNER_INTRO} Harbor Notes, Summit Supplements, and Northline Tables are made-up example partners. Every doctor and number on these pages is an example too.
          </p>

          <section className="mt-10" aria-labelledby="flow-title" data-demo-section="flow">
            <h2 id="flow-title" className="text-2xl font-black text-neuro-navy">How it connects</h2>
            <ol className="mt-5 flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
              {FLOW.map((item, i) => (
                <li key={item.step} className="flex flex-col items-stretch gap-2 lg:flex-1 lg:flex-row lg:items-center">
                  <Link href={item.href} className="block flex-1 rounded-3xl border-2 border-neuro-navy/10 bg-white p-5 hover:border-neuro-orange">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-neuro-orange-ink text-sm font-black text-white">{item.step}</span>
                    <p className="mt-3 text-lg font-black text-neuro-navy">{item.title}</p>
                    <p className="mt-1 text-sm text-gray-600">{item.body}</p>
                  </Link>
                  {i < FLOW.length - 1 ? (
                    <span aria-hidden className="text-center text-3xl font-black text-neuro-orange-ink">
                      <span className="lg:hidden">↓</span>
                      <span className="hidden lg:inline">→</span>
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
            <div className="mt-3 rounded-3xl bg-neuro-navy p-5 text-white">
              <p className="text-sm font-bold">Every plan includes live click and lead tracking in the partner portal, plus a quarterly summary.</p>
              <div className="mt-2 flex flex-wrap gap-4">
                <Link href={demoHref("growth", "report")} className="inline-flex min-h-11 items-center text-sm font-bold text-[#F4A86F] underline">See the example report</Link>
                <Link href="/partners/demo/partner-portal" className="inline-flex min-h-11 items-center text-sm font-bold text-[#F4A86F] underline">See the partner portal</Link>
              </div>
            </div>
          </section>

          <section className="mt-10 grid gap-6 lg:grid-cols-3">
            {PARTNER_TIERS.map((tier) => (
              <article key={tier.key} className={`rounded-3xl bg-white p-6 ${tier.recommended ? "shadow-lg ring-4 ring-neuro-orange-ink" : "border border-black/5"}`}>
                <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">{tier.recommended ? "Main plan" : "Plan"}</p>
                <h2 className="mt-1 text-2xl font-black text-neuro-navy">{tier.name}</h2>
                <p className="mt-2 text-lg font-black text-neuro-orange-ink">
                  {tier.key === "category-owner"
                    ? `${tier.annualPrice} / year, paid annually`
                    : `${tier.monthlyPrice} / month, or ${tier.annualPrice} / year paid up front`}
                </p>
                <p className="mt-2 text-sm text-gray-600">{tier.bestFor}</p>
                <ul className="mt-4 space-y-2 text-sm text-gray-700">
                  {tier.includesLead ? <li className="font-bold text-neuro-navy">{tier.includesLead}</li> : null}
                  {tier.includes.map((item) => (
                    <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{item}</span></li>
                  ))}
                </ul>
              </article>
            ))}
          </section>

          <section id="packages" className="mt-14">
            <h2 className="text-3xl font-black text-neuro-navy">The plans and the pages they get</h2>
            <p className="mt-2 max-w-2xl text-gray-600">Click the pages in order on the call. Each line is what to say on that page. Every partner and number is example data.</p>
            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              {DEMO_TIERS.map((tier) => (
                <article key={tier.key} id={tier.key} className={`flex flex-col rounded-3xl bg-white p-6 ${tier.key === "growth" ? "shadow-lg ring-4 ring-neuro-orange-ink" : "border border-black/5"}`} data-demo-tier={tier.key}>
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">{tier.key === "growth" ? "Main plan" : "Plan"}</p>
                  <h3 className="mt-1 text-2xl font-black text-neuro-navy">{tier.name}</h3>
                  <p className="mt-1 text-lg font-black text-neuro-orange-ink">{tier.price}</p>
                  <p className="mt-1 text-xs text-gray-500">Example partner: {tier.partner.name}</p>
                  <details className="mt-3 text-sm text-gray-700">
                    <summary className="cursor-pointer font-bold text-neuro-navy">What is included</summary>
                    <ul className="mt-2 space-y-1">
                      {tier.includes.map((item) => (
                        <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{item}</span></li>
                      ))}
                    </ul>
                  </details>
                  <ol className="mt-4 space-y-2">
                    {tier.pages.map((page, i) => (
                      <li key={page}>
                        <Link href={demoHref(tier.key, page)} className="flex gap-3 rounded-2xl bg-neuro-cream p-3 hover:bg-[#FCEBDF]">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-neuro-navy text-xs font-black text-white">{i + 1}</span>
                          <span className="min-w-0">
                            <span className="block font-bold text-neuro-navy">{PAGE_INFO[page].label} <span className="text-xs font-normal text-gray-500">· {PAGE_INFO[page].who}</span></span>
                            <span className="block text-sm text-gray-600">&ldquo;{talkTrack(tier, page)}&rdquo;</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </article>
              ))}
            </div>
          </section>

          <section id="partner-portal" className="mt-14 rounded-3xl bg-neuro-navy p-6 text-white md:p-8" data-demo-section="partner-portal">
            <p className="text-xs font-black uppercase tracking-widest text-[#F4A86F]">The partner side</p>
            <h2 className="mt-1 text-3xl font-black text-white">Your partner portal</h2>
            <p className="mt-2 max-w-2xl text-white/80">What a partner sees when they log in: who saw them, who claimed, who registered, and which doctors raised a hand. Example portal for Summit Supplements on Growth Partner. Items marked Preview are ideas, not part of a plan yet.</p>
            <Link href="/partners/demo/partner-portal" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-5 text-sm font-bold">Open the partner portal</Link>
            <div className="mt-6 rounded-2xl bg-white/10 p-4">
              <p className="text-sm font-black">Show both sides of one moment</p>
              <ol className="mt-3 grid gap-2 text-sm md:grid-cols-3">
                <li><Link href="/partners/demo/partner-portal/sessions" className="block rounded-xl bg-white/10 p-3 hover:bg-white/20"><strong>1. Partner posts a live demo</strong><span className="block text-white/70">Partner portal, Live demos</span></Link></li>
                <li><Link href={demoHref("growth", "session")} className="block rounded-xl bg-white/10 p-3 hover:bg-white/20"><strong>2. A member sees it and registers</strong><span className="block text-white/70">Member portal, Live demos</span></Link></li>
                <li><Link href="/partners/demo/partner-portal/sessions#registrants" className="block rounded-xl bg-white/10 p-3 hover:bg-white/20"><strong>3. Partner sees the registrant</strong><span className="block text-white/70">Partner portal, registrants list</span></Link></li>
              </ol>
            </div>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {PORTAL_SECTIONS.map((s) => (
                <li key={s.key}>
                  <Link href={s.key === "home" ? "/partners/demo/partner-portal" : `/partners/demo/partner-portal/${s.key}`} className="block h-full rounded-xl bg-white p-3 text-neuro-navy hover:bg-[#FCEBDF]">
                    <span className="block font-bold">{s.label}{s.status === "preview" ? <span className="ml-2 rounded-full bg-[#EFE5F5] px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#5C3473]">Preview</span> : null}</span>
                    <span className="mt-1 block text-xs text-gray-600">&ldquo;{s.say}&rdquo;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12 rounded-3xl bg-white p-6">
            <h2 className="text-2xl font-black text-neuro-navy">Simple terms</h2>
            <ul className="mt-3 space-y-2 text-sm text-gray-700">
              {PARTNER_TERMS.map((item) => (
                <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{item}</span></li>
              ))}
            </ul>
          </section>

          <section className="mt-12 rounded-3xl bg-white p-6">
            <h2 className="text-2xl font-black text-neuro-navy">Walk through each plan</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {PLAN_NOTES.map((plan) => (
                <div key={plan.name} className="flex flex-col rounded-2xl border border-black/5 p-4">
                  <p className="font-black text-neuro-navy">{plan.name}</p>
                  <p className="mt-1 text-2xl font-black text-neuro-orange-ink">{plan.price}</p>
                  <p className="mt-2 flex-1 text-sm text-gray-600">{plan.note}</p>
                  {plan.href ? <Link href={plan.href} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-neuro-orange-ink">Show it</Link> : null}
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8 rounded-3xl bg-white p-6">
            <h2 className="text-2xl font-black text-neuro-navy">What we protect</h2>
            <p className="mt-3 text-sm text-gray-700">{PARTNER_PROTECT}</p>
          </section>

          <section className="mt-8 rounded-3xl bg-neuro-navy p-6 text-white">
            <h2 className="text-2xl font-black">Let&apos;s talk</h2>
            <p className="mt-2 text-white/80">Ask Dr. Ray for a 15-minute partnership call. neurochiro.co</p>
            <a href={PARTNER_CALL_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-5 text-sm font-bold">{PARTNER_CALL_CTA}</a>
          </section>
        </main>
        <Footer />
      </div>
    </DemoSiteChrome>
  );
}
