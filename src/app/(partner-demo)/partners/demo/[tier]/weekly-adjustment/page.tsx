import Link from "next/link";
import { notFound } from "next/navigation";
import { Instagram, Mic2, Star, Video } from "lucide-react";
import { socialDisclosure } from "@/lib/synapse/disclosure";
import DemoPortalFrame from "@/components/partner-demo/portal-frame";
import DemoBar from "@/components/partner-demo/demo-bar";
import { DEMO_TIERS, demoHref, tierByKey } from "@/lib/partner-demo/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return DEMO_TIERS.filter((t) => t.pages.includes("weekly-adjustment")).map((t) => ({ tier: t.key }));
}

export default async function DemoWeeklyAdjustmentPage({ params }: { params: Promise<{ tier: string }> }) {
  const { tier: key } = await params;
  const tier = tierByKey(key);
  if (!tier) notFound();
  const p = tier.partner;

  const segments = [
    { time: "8:00", title: "Open", desc: "Dr. Ray opens the show with what's new at NeuroChiro" },
    { time: "8:05", title: "Featured Doctor", desc: "This week's guest doctor joins. Quick intro about their practice." },
    { time: "8:07", title: "Your Questions", desc: "Dr. Ray and the guest answer real questions collected during the week." },
    { time: "8:25", title: `Partner feature: ${p.name}`, desc: `A few minutes with ${p.name} on what member doctors should know, plus the member perk.`, partner: true },
    { time: "8:30", title: "Live Q&A", desc: "Open it up to the live audience." },
    { time: "8:50", title: "Close", desc: "\"You've been adjusted.\" See you next Thursday." },
  ];

  return (
    <DemoPortalFrame tier={tier} active="weekly" title="The Weekly Adjustment">
      <div className="space-y-6" data-demo-page="weekly-adjustment">
        <header>
          <h1 className="text-[26px] font-bold leading-8 text-[#15202B]">The Weekly Adjustment</h1>
          <p className="mt-1 text-[15px] leading-6 text-[#5b6773]">Real questions. Real doctors. Every Thursday.</p>
        </header>

        <div className="rounded-xl border border-[#E7E2D8] bg-white p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#FCEBDF]"><Video className="h-7 w-7 text-[#D66829]" /></div>
            <div className="flex-1">
              <p className="mb-1 text-sm font-bold text-[#D66829]">Next episode</p>
              <h2 className="text-xl font-bold text-[#15202B]">Thursday · 8 PM ET</h2>
              <p className="mt-1 text-sm text-[#5b6773]">Live on Dr. Ray&apos;s Instagram, @dr.raymondnichols</p>
              <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#F5F3EF] px-4 py-3">
                <Star className="h-4 w-4 text-[#D66829]" />
                <span className="text-sm text-[#3d4a57]">This week&apos;s partner feature: <strong className="text-[#15202B]">{p.name}</strong></span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1a2e40] to-[#162231] p-6">
          <h3 className="mb-5 text-sm font-bold text-white">How the Show Works</h3>
          <div className="space-y-4">
            {segments.map((s) => (
              <div key={s.title} className={`flex items-start gap-4 ${s.partner ? "rounded-xl bg-[#D66829]/20 p-3 ring-1 ring-[#D66829]" : ""}`}>
                <div className="w-12 shrink-0 text-right"><span className="font-mono text-xs text-white/40">{s.time}</span></div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06]">
                  {s.partner ? <Star className="h-4 w-4 text-neuro-orange" /> : <Mic2 className="h-4 w-4 text-neuro-orange" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white/90">{s.title}</p>
                  <p className="mt-0.5 text-xs text-white/50">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5" data-demo-card="ig-post">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">How it shows on Instagram</p>
          <div className="mx-auto mt-3 max-w-sm overflow-hidden rounded-2xl border border-gray-200">
            <div className="flex items-center gap-2 px-3 py-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1E2D3B] text-[10px] font-black text-white">NC</span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#15202B]">dr.raymondnichols</p>
                <p className="truncate text-[10px] text-gray-500">{socialDisclosure(p.name)}</p>
              </div>
              <Instagram className="ml-auto h-4 w-4 text-gray-400" />
            </div>
            <div className="grid aspect-square place-items-center bg-gradient-to-br from-[#1E2D3B] to-[#B4501A] p-6 text-center text-white">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-white/70">The Weekly Adjustment</p>
                <p className="mt-2 text-2xl font-black">Thursday 8 PM ET</p>
                <p className="mt-2 text-sm">Partner feature: {p.name}</p>
                <p className="mt-4 text-xs text-white/70">Members: your perk is in Member Discounts</p>
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-gray-500">Every feature is labeled as a paid partnership.</p>
        </div>

        <p className="text-sm text-gray-600">
          {tier.name} includes 1 guest spot each quarter on The Weekly Adjustment. Members who want the perk after the show go straight to{" "}
          <Link href={demoHref(tier.key, "portal")} className="font-bold text-[#D66829] underline">Member Discounts</Link>.
        </p>
      </div>
      <DemoBar tier={tier} page="weekly-adjustment" />
    </DemoPortalFrame>
  );
}
