import type { Metadata } from "next";
import Footer from "@/components/landing/Footer";

export const metadata: Metadata = {
  title: "Partner with NeuroChiro | NeuroChiro",
  description: "A spot gets you seen. NeuroChiro gets you recommended. Partner packages for brands that want to be tried, taught and tracked by nervous system chiropractors.",
  alternates: { canonical: "https://www.neurochiro.co/marketplace/pricing" },
};

const CALL_URL = "https://calendly.com/drray-neurochirodirectory/neurochiro-partnership-call";
const CTA = "Book a 15-min partner call";

const PILLARS = [
  {
    name: "Trust",
    points: ["A doctor-tested trial", "The Doctor-Tested badge"],
  },
  {
    name: "Teach",
    points: [
      "Teaching sessions with member doctors",
      "A feature on The Weekly Adjustment, Dr. Ray's Instagram Live show",
      "Behind-the-product content",
    ],
  },
  {
    name: "Track",
    points: ["A NeuroChiro tracking link", "Quarterly results reports"],
  },
];

type Tier = {
  name: string;
  tag: string;
  price: string;
  per: string;
  note?: string;
  includes: string[];
  recommended?: boolean;
};

const TIERS: Tier[] = [
  {
    name: "Ally",
    tag: "Not exclusive",
    price: "$1,490",
    per: " / year",
    note: "Add-ons available.",
    includes: ["A vendor page", "A member-wallet perk", "A Synapse listing", "Basic link tracking"],
  },
  {
    name: "Founding Partner",
    tag: "Recommended",
    price: "$750",
    per: " / month",
    note: "Or $8,100 a year paid up front (10% off).",
    recommended: true,
    includes: [
      "Everything in Ally",
      "A doctor-tested trial with a Doctor-Tested badge",
      "4 teaching sessions (one a quarter)",
      "4 Weekly Adjustment features",
      "Behind-the-product content",
      "A NeuroChiro tracking link",
      "Quarterly results reports",
      "A 12-month price lock",
    ],
  },
  {
    name: "Founding Partner, Performance",
    tag: "Pay per result",
    price: "$500",
    per: " / month + a share of tracked sales",
    note: "Rev share set on our call.",
    includes: [
      "Everything in Ally",
      "2 teaching sessions",
      "2 Weekly Adjustment features",
      "A NeuroChiro tracking link",
      "Quarterly results reports",
      "A 12-month price lock",
    ],
  },
];

const ADDONS = [
  { name: "Spotlight feature", price: "$500" },
  { name: "Proof Panel (doctor-tested trial)", price: "$2,500" },
  { name: "Seminar teaching slot", price: "$1,000" },
  { name: "Student Launch Kit", price: "$2,500" },
];

const NOT_INCLUDED = [
  "Doctor contact lists are never sold or shared. You only see doctors who choose to connect with you.",
  "No ad blasts to our doctors",
  "Packages are non-exclusive unless you add a category lane.",
];

function CallButton({ primary, label = CTA }: { primary?: boolean; label?: string }) {
  return (
    <a
      href={CALL_URL}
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

export default function MarketplacePricingPage() {
  return (
    <div className="min-h-dvh bg-neuro-cream">
      <main data-nc-partner-pricing="ready" className="mx-auto max-w-6xl px-5 pb-20 pt-28">
        <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Synapse partners</p>
        <h1 className="mt-2 text-4xl font-black text-neuro-navy md:text-5xl">Partner with NeuroChiro</h1>
        <p className="mt-3 text-xl font-bold text-neuro-orange-ink md:text-2xl">A spot gets you seen. NeuroChiro gets you recommended.</p>
        <p className="mt-4 max-w-2xl text-gray-600">
          Our partners get tried, taught and tracked by nervous system chiropractors. Your product is tested by real doctors, taught to our member doctors, and tracked so you can see what it did.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {PILLARS.map((pillar) => (
            <section key={pillar.name} className="rounded-3xl border border-black/5 bg-white p-5">
              <h2 className="text-xl font-black text-neuro-navy">{pillar.name}</h2>
              <ul className="mt-3 space-y-2 text-sm text-gray-700">
                {pillar.points.map((point) => (
                  <li key={point} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{point}</span></li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <h2 className="mt-14 text-3xl font-black text-neuro-navy">Partner packages</h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {TIERS.map((tier) => (
            <article
              key={tier.name}
              className={`relative flex flex-col rounded-3xl bg-white p-6 ${tier.recommended ? "shadow-lg ring-4 ring-neuro-orange-ink" : "border border-black/5"}`}
            >
              {tier.recommended ? (
                <span className="absolute -top-3 left-5 rounded-full bg-neuro-orange-ink px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">Recommended</span>
              ) : null}
              <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">{tier.recommended ? "Most partners start here" : tier.tag}</p>
              <h3 className="mt-1 text-2xl font-black text-neuro-navy">{tier.name}</h3>
              <p className="mt-3 text-4xl font-black text-neuro-orange-ink">
                {tier.price}
                <span className="text-sm font-bold text-gray-500">{tier.per}</span>
              </p>
              {tier.note ? <p className="mt-1 text-sm font-bold text-neuro-navy">{tier.note}</p> : null}
              <p className="mt-5 text-xs font-black uppercase tracking-widest text-neuro-navy">What&apos;s included</p>
              <ul className="mt-3 flex-1 space-y-2 text-sm text-gray-700">
                {tier.includes.map((item) => (
                  <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{item}</span></li>
                ))}
              </ul>
              <div className="mt-6">
                <CallButton primary={tier.recommended} />
              </div>
            </article>
          ))}
        </div>

        <section id="add-ons" className="mt-12 rounded-3xl bg-white p-6">
          <h2 className="text-2xl font-black text-neuro-navy">Add-ons</h2>
          <p className="mt-1 text-sm text-gray-600">Add to any package. We will set them up with you on the call.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ADDONS.map((addon) => (
              <div key={addon.name} className="flex flex-col rounded-2xl border border-black/5 p-4">
                <p className="font-black text-neuro-navy">{addon.name}</p>
                <p className="mt-1 text-2xl font-black text-neuro-orange-ink">{addon.price}</p>
                <div className="mt-3 flex-1" />
                <CallButton />
              </div>
            ))}
          </div>
        </section>


        <section id="category-exclusivity" className="mt-12">
          <h2 className="text-3xl font-black text-neuro-navy">Category exclusivity</h2>
          <p className="mt-2 max-w-2xl text-gray-600">Own your lane. One partner per product category, for 12 months.</p>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <article className="relative flex flex-col rounded-3xl border border-black/5 bg-white p-6">
              <h3 className="text-2xl font-black text-neuro-navy">Exclusive Founding Partner</h3>
              <p className="mt-3 text-4xl font-black text-neuro-orange-ink">
                from $15,000
                <span className="text-sm font-bold text-gray-500"> / year</span>
              </p>
              <p className="mt-1 text-sm font-bold text-neuro-navy">Paid annually up front.</p>
              <p className="mt-5 text-xs font-black uppercase tracking-widest text-neuro-navy">What&apos;s included</p>
              <ul className="mt-3 flex-1 space-y-2 text-sm text-gray-700">
                <li className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>Everything in Founding Partner</span></li>
                <li className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>Your product lane locked for 12 months</span></li>
                <li className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>Renewal can rise no more than 25%</span></li>
              </ul>
              <div className="mt-6">
                <CallButton primary label="Talk to us about a lane" />
              </div>
            </article>
            <div className="flex flex-col justify-center rounded-3xl border border-black/5 bg-white p-6">
              <h3 className="text-xl font-black text-neuro-navy">Lanes that can be locked</h3>
              <ul className="mt-3 space-y-2 text-sm text-gray-700">
                <li className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>Adjusting tables</span></li>
                <li className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>Nervous system scanning and assessment technology</span></li>
                <li className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>AI reception and front-desk software</span></li>
              </ul>
              <p className="mt-3 text-sm font-bold text-neuro-navy">Supplements: open for now.</p>
              <h3 className="mt-6 text-xl font-black text-neuro-navy">Always open (never exclusive)</h3>
              <p className="mt-2 text-sm text-gray-700">Coaching, education and seminars. Doctors value hearing from more than one voice.</p>
              <p className="mt-6 text-sm text-gray-600">Lanes are specific products, not broad categories. Availability is confirmed on a call.</p>
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-3xl bg-white p-6">
          <h2 className="text-2xl font-black text-neuro-navy">What&apos;s not included</h2>
          <ul className="mt-3 space-y-2 text-sm text-gray-700">
            {NOT_INCLUDED.map((item) => (
              <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">x</span><span>{item}</span></li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}
