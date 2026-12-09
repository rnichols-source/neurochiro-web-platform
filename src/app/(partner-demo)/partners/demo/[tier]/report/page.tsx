import { notFound } from "next/navigation";
import { BarChart3, Link2, Lock } from "lucide-react";
import Footer from "@/components/landing/Footer";
import DemoSiteChrome from "@/components/partner-demo/site-chrome";
import DemoBar, { ExampleBadge } from "@/components/partner-demo/demo-bar";
import { DEMO_TIERS, tierByKey } from "@/lib/partner-demo/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return DEMO_TIERS.filter((t) => t.pages.includes("report")).map((t) => ({ tier: t.key }));
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-4">
      <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">{label}</p>
      <p className="mt-1 text-3xl font-black text-neuro-navy">{value}</p>
      {note ? <p className="mt-1 text-xs text-gray-500">{note}</p> : null}
    </div>
  );
}

export default async function DemoReportPage({ params }: { params: Promise<{ tier: string }> }) {
  const { tier: key } = await params;
  const tier = tierByKey(key);
  if (!tier) notFound();
  const p = tier.partner;

  return (
    <DemoSiteChrome>
      <div className="min-h-dvh bg-neuro-cream" data-demo-page="report">
        <main className="mx-auto max-w-5xl px-5 pb-12 pt-28">
          <ExampleBadge />
          <p className="mt-3 text-xs font-black uppercase tracking-widest text-neuro-orange-ink">For {p.name}</p>
          <h1 className="mt-1 text-4xl font-black text-neuro-navy">{tier.fullReports ? "Quarterly results report" : "Link tracking"}</h1>
          <p className="mt-2 text-gray-600">{tier.fullReports ? "Q1 2027 · January 1 to March 31" : "Clicks from NeuroChiro to your site, this quarter"} · Example numbers for the walkthrough</p>

          <section className="mt-6 flex flex-col gap-3 rounded-2xl bg-white p-4 sm:flex-row sm:items-center">
            <Link2 className="h-5 w-5 shrink-0 text-neuro-orange" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-neuro-navy">{tier.fullReports ? "Your NeuroChiro tracking link" : "Your tracked link"}</p>
              <p className="truncate font-mono text-sm text-gray-600">{p.trackingLink}</p>
            </div>
            <p className="text-xs text-gray-500">Every click from your page, the directory, the portal and sessions runs through it.</p>
          </section>

          {tier.laneLocked ? (
            <section className="mt-4 flex items-center gap-3 rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-900">
              <Lock className="h-5 w-5 shrink-0" /> Your lane: {p.lane}. Locked to you through December 31, 2027. No other {p.lane?.toLowerCase()} partner can join.
            </section>
          ) : null}

          {tier.fullReports ? (
            <>
              <h2 className="mt-8 text-xl font-black text-neuro-navy">Reach</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Stat label="Partner page views" value="1,240" />
                <Stat label="Directory card views" value="2,310" />
                <Stat label="Codes revealed" value="86" note="Paying members only" />
              </div>
              <h2 className="mt-8 text-xl font-black text-neuro-navy">Action</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Stat label="Tracked clicks to you" value="412" />
                <Stat label="Member-reported savings" value="$9,860" note="Logged by members in Member Discounts" />
                <Stat label="Member rating" value="4.7 / 5" note="From 31 ratings" />
              </div>
              {tier.revShare ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Stat label="Tracked sales" value="$18,400" note="From your tracking link" />
                  <Stat label="Revenue share due" value="Set on our call" note="Your rate times tracked sales" />
                </div>
              ) : null}
              <h2 className="mt-8 text-xl font-black text-neuro-navy">Teaching and features</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Stat label="Session registrations" value="64" note={`Session 1 of ${tier.sessions}`} />
                <Stat label="Live plus replay views" value="118" />
                <Stat label="Weekly Adjustment features" value={`1 of ${tier.features}`} note="Delivered this quarter" />
              </div>
              {tier.doctorTested ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Stat label="Doctor-tested trial" value={`${p.trial.doctors} doctors`} note={`${p.trial.weeks} weeks, quotes on your page`} />
                  <Stat label="Badge" value="Doctor-Tested" note="Shown on your page, card and perk" />
                </div>
              ) : null}
            </>
          ) : (
            <>
              <h2 className="mt-8 text-xl font-black text-neuro-navy">Clicks to your site</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Stat label="From your partner page" value="96" />
                <Stat label="From Member Discounts" value="41" />
                <Stat label="From the member portal" value="58" />
              </div>
              <p className="mt-6 flex items-start gap-2 rounded-2xl bg-white p-4 text-sm text-gray-700">
                <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-neuro-orange" />
                Full quarterly results reports, with code reveals, member savings, sessions and features, come with the Founding Partner packages.
              </p>
            </>
          )}
        </main>
        <Footer />
        <DemoBar tier={tier} page="report" />
      </div>
    </DemoSiteChrome>
  );
}
