import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayCircle, ShieldCheck, Lock } from "lucide-react";
import PartnerDisclosure from "@/components/synapse/PartnerDisclosure";
import { partnerTierLabel } from "@/lib/synapse/disclosure";
import DemoPortalFrame from "@/components/partner-demo/portal-frame";
import DemoBar, { PartnerSideLink } from "@/components/partner-demo/demo-bar";
import { DemoPerkActions } from "@/components/partner-demo/interactive";
import { DEMO_TIERS, demoHref, tierByKey } from "@/lib/partner-demo/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return DEMO_TIERS.filter((t) => t.pages.includes("portal")).map((t) => ({ tier: t.key }));
}

export default async function DemoPortalSynapse({ params }: { params: Promise<{ tier: string }> }) {
  const { tier: key } = await params;
  const tier = tierByKey(key);
  if (!tier) notFound();
  const p = tier.partner;

  return (
    <DemoPortalFrame tier={tier} active="synapse" title="Member Discounts">
      <div className="space-y-8" data-demo-page="portal">
        <header>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#D66829]">NeuroChiro partners</p>
          <h1 className="font-heading text-3xl font-black text-[#1E2D3B]">Member Discounts</h1>
          <p className="mt-1 text-sm text-gray-600">Member deals for United States.</p>
        </header>

        <section className="rounded-2xl bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Saved this year</p>
          <p className="mt-1 text-2xl font-black text-[#1E2D3B]">$640</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-[#D66829]" style={{ width: "65%" }} />
          </div>
          <p className="mt-2 text-sm text-gray-600">$640 of $990 toward your membership. (Example numbers.)</p>
        </section>

        {tier.sessions > 0 ? (
          <Link href={demoHref(tier.key, "session")} className="flex items-center gap-4 rounded-2xl bg-[#1E2D3B] p-4 text-white">
            <PlayCircle className="h-10 w-10 shrink-0 text-[#F4A86F]" />
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#F4A86F]">Teaching session from {p.name}</p>
              <p className="font-bold">{p.session.title}</p>
              <p className="text-xs text-white/70">{p.session.when}</p>
            </div>
          </Link>
        ) : null}

        <section className="space-y-3">
          <h2 className="font-heading text-lg font-black text-[#1E2D3B]">{p.category}</h2>
          <article className="space-y-3 rounded-2xl bg-white p-4 ring-2 ring-[#D66829]" data-demo-card="perk">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">{partnerTierLabel(tier.disclosure)}</p>
              <h3 className="font-heading text-lg font-black text-[#1E2D3B]">{p.name}</h3>
              <p className="font-bold">{p.perkTitle}</p>
              <p className="mt-1 text-sm text-gray-600">{p.perkDetail}</p>
              <p className="mt-1 text-sm text-gray-500">{p.perkValue}</p>
              {tier.doctorTested || tier.laneLocked ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {tier.doctorTested ? <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-green-700"><ShieldCheck className="h-3 w-3" /> Doctor-Tested</span> : null}
                  {tier.laneLocked ? <span className="inline-flex items-center gap-1 rounded-full bg-yellow-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-yellow-800"><Lock className="h-3 w-3" /> Only {p.lane?.toLowerCase()} partner</span> : null}
                </div>
              ) : null}
            </div>
            <PartnerDisclosure kind={tier.disclosure} />
            <DemoPerkActions code={p.code} website={p.website} partnerName={p.name} />
            {tier.key !== "ally" ? <PartnerSideLink href="/partners/demo/partner-portal/offer" label="see this claim in your portal" /> : null}
            <Link href={demoHref(tier.key, "partner-page")} className="inline-flex min-h-11 items-center text-sm font-bold text-[#1E2D3B] underline">
              See the {p.name} page
            </Link>
          </article>
        </section>

        <section className="rounded-2xl bg-white p-4">
          <h2 className="font-heading text-lg font-black text-[#1E2D3B]">How a member uses this</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-700">
            <li>Opens Member Discounts in the portal and finds your perk.</li>
            <li>Taps Reveal code. The code is never on the public page, so only paying members get it.</li>
            <li>Clicks through to your checkout on your tracking link and buys.</li>
            <li>Logs what they saved and rates you. That shows up in your report.</li>
          </ol>
        </section>
      </div>
      <DemoBar tier={tier} page="portal" />
    </DemoPortalFrame>
  );
}
