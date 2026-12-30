import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import Footer from "@/components/landing/Footer";
import PartnerDisclosure from "@/components/synapse/PartnerDisclosure";
import DemoSiteChrome from "@/components/partner-demo/site-chrome";
import DemoBar, { ExampleBadge } from "@/components/partner-demo/demo-bar";
import { DEMO_TIERS, demoHref, tierByKey } from "@/lib/partner-demo/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return DEMO_TIERS.filter((t) => t.pages.includes("discounts")).map((t) => ({ tier: t.key }));
}

// Made-up neighbors so the directory looks like it will with several partners.
const OTHERS = [
  { name: "Brightpath Software", initials: "BS", category: "Practice Software & EHR", blurb: "Scheduling and notes built for cash practices.", kind: "partner" as const },
  { name: "Clearwave Marketing", initials: "CM", category: "Marketing & Branding", blurb: "Local marketing for family chiropractic offices.", kind: "partner" as const },
  { name: "Kindred Pillows", initials: "KP", category: "Orthotics, Supports & Recovery", blurb: "Cervical pillows community members take home.", kind: "partner" as const },
];

export default async function DemoDiscountsPage({ params }: { params: Promise<{ tier: string }> }) {
  const { tier: key } = await params;
  const tier = tierByKey(key);
  if (!tier) notFound();
  const p = tier.partner;
  const categories = [p.category, ...OTHERS.map((o) => o.category)];

  return (
    <DemoSiteChrome>
      <div className="min-h-dvh bg-[#F5F3EF]" data-demo-page="discounts">
        <section className="bg-[#F5F3EF] px-6 pb-16 pt-32">
          <div className="mx-auto max-w-3xl text-center">
            <ExampleBadge className="mb-4" />
            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.4em] text-[#D66829]">NeuroChiro partners</p>
            <h1 className="mb-4 font-heading text-4xl font-black text-[#1E2D3B] md:text-6xl">Member Discounts</h1>
            <p className="mx-auto mb-4 max-w-xl text-lg text-gray-600">Members get exclusive discounts from vetted NeuroChiro partners.</p>
            <p className="mx-auto mb-8 max-w-xl text-lg text-gray-600">4 active seats across 4 categories.</p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
              <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D66829] px-6 py-3 text-sm font-bold text-white">
                Partner with NeuroChiro <ArrowRight className="h-4 w-4" />
              </span>
              <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1E2D3B] px-6 py-3 text-sm font-bold text-white">
                Apply as a partner <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-8">
          <div className="flex flex-wrap gap-2">
            {categories.map((name) => (
              <span key={name} className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 bg-white px-3 text-sm font-bold text-[#1E2D3B]">
                {name} · 1
              </span>
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-20 sm:grid-cols-2">
          <article className="relative flex flex-col rounded-2xl bg-white p-6 ring-4 ring-[#D66829]" data-demo-card="partner">
            <span className="absolute -top-3 left-5 rounded-full bg-[#D66829] px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">This is you</span>
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E2D3B] text-sm font-black text-white">{p.initials}</div>
              <div>
                <h2 className="font-heading text-lg font-black text-[#1E2D3B]">{p.name}</h2>
                <p className="text-xs text-gray-400">{p.category}</p>
              </div>
            </div>
            {tier.doctorTested || tier.laneLocked ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {tier.doctorTested ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-green-700"><ShieldCheck className="h-3 w-3" /> Doctor-Tested</span>
                ) : null}
                {tier.laneLocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-yellow-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-yellow-800"><Lock className="h-3 w-3" /> Only {p.lane?.toLowerCase()} partner</span>
                ) : null}
              </div>
            ) : null}
            <p className="mb-4 line-clamp-3 text-sm text-gray-500">{p.shortDescription}</p>
            <PartnerDisclosure kind={tier.disclosure} />
            <p className="mt-3 text-sm text-gray-600">Members unlock this perk in the portal.</p>
            <div className="mt-4 flex gap-2">
              <Link href={demoHref(tier.key, "partner-page")} className="inline-flex min-h-11 items-center rounded-xl bg-gray-100 px-4 text-sm font-bold text-[#1E2D3B]">Details</Link>
              <a href={p.website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white">
                Visit <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
          {OTHERS.map((o) => (
            <article key={o.name} className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 opacity-70">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E2D3B] text-sm font-black text-white">{o.initials}</div>
                <div>
                  <h2 className="font-heading text-lg font-black text-[#1E2D3B]">{o.name}</h2>
                  <p className="text-xs text-gray-400">{o.category}</p>
                </div>
              </div>
              <p className="mb-4 line-clamp-3 text-sm text-gray-500">{o.blurb}</p>
              <PartnerDisclosure kind={o.kind} />
              <p className="mt-3 text-sm text-gray-600">Members unlock this perk in the portal.</p>
              <p className="mt-4 text-[11px] text-gray-400">Made-up partner for the example.</p>
            </article>
          ))}
        </section>
        <Footer />
        <DemoBar tier={tier} page="discounts" />
      </div>
    </DemoSiteChrome>
  );
}
