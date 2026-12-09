import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, MapPin, Play, Users } from "lucide-react";
import PartnerDisclosure from "@/components/synapse/PartnerDisclosure";
import DemoPortalFrame from "@/components/partner-demo/portal-frame";
import DemoBar, { PartnerSideLink } from "@/components/partner-demo/demo-bar";
import { DemoRegister } from "@/components/partner-demo/interactive";
import { DEMO_TIERS, demoHref, tierByKey } from "@/lib/partner-demo/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return DEMO_TIERS.filter((t) => t.pages.includes("session")).map((t) => ({ tier: t.key }));
}

const QUARTERS = ["Q1 2027", "Q2 2027", "Q3 2027", "Q4 2027"];

export default async function DemoSessionPage({ params }: { params: Promise<{ tier: string }> }) {
  const { tier: key } = await params;
  const tier = tierByKey(key);
  if (!tier) notFound();
  const p = tier.partner;
  const slots = tier.sessions === 4 ? QUARTERS : ["Q1 2027", "Q3 2027"];

  return (
    <DemoPortalFrame tier={tier} active="sessions" title="Teaching sessions">
      <div className="space-y-6" data-demo-page="session">
        <header>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#D66829]">For member doctors</p>
          <h1 className="font-heading text-3xl font-black text-[#1E2D3B]">Teaching sessions</h1>
          <p className="mt-1 text-sm text-gray-600">Live classes from NeuroChiro partners. Register here, join live, or watch the replay any time.</p>
        </header>

        <section className="rounded-2xl border border-[#E7E2D8] bg-[#FCEBDF] p-4 text-sm text-[#15202B]">
          <p className="font-bold">What a teaching session is</p>
          <p className="mt-1">A partner teaches member doctors something useful for their office, live. It is a class, not a sales pitch. Members ask questions, and the replay stays here in the portal and on the partner page.</p>
        </section>

        <article className="space-y-4 rounded-2xl bg-white p-5" data-demo-card="upcoming">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">Next live session</p>
          <h2 className="font-heading text-2xl font-black text-[#1E2D3B]">{p.session.title}</h2>
          <div className="grid gap-2 text-sm text-gray-700 sm:grid-cols-2">
            <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#D66829]" /> {p.session.when}</p>
            <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#D66829]" /> {p.session.length}</p>
            <p className="flex items-center gap-2"><Users className="h-4 w-4 text-[#D66829]" /> Taught by {p.session.host}, {p.session.hostTitle}</p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#D66829]" /> Members only</p>
          </div>
          <div>
            <p className="text-sm font-bold text-[#1E2D3B]">What you will learn</p>
            <ul className="mt-2 space-y-1 text-sm text-gray-700">
              {p.session.outline.map((line) => (
                <li key={line} className="flex gap-2"><span aria-hidden className="font-black text-[#D66829]">+</span>{line}</li>
              ))}
            </ul>
          </div>
          <DemoRegister />
          <PartnerSideLink href="/partners/demo/partner-portal/sessions#registrants" label="see this registration come in" />
          <PartnerDisclosure kind="sponsored" />
        </article>

        <article className="space-y-4 rounded-2xl bg-white p-5" data-demo-card="replay">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">Replay view</p>
          <div className="relative grid aspect-video place-items-center overflow-hidden rounded-xl bg-[#1E2D3B]">
            <div className="absolute inset-0 bg-gradient-to-br from-[#1E2D3B] to-[#2C3E50]" />
            <div className="relative text-center text-white">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#D66829]"><Play className="h-7 w-7" /></span>
              <p className="mt-3 font-bold">{p.session.title}</p>
              <p className="text-xs text-white/60">Replay · 30 min · example video</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href={demoHref(tier.key, "portal")} className="flex min-h-11 items-center justify-center rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white">
              Get the {p.name} member perk
            </Link>
            <Link href={demoHref(tier.key, "partner-page")} className="flex min-h-11 items-center justify-center rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white">
              Ask {p.name} a question
            </Link>
          </div>
        </article>

        <section className="rounded-2xl bg-white p-5">
          <h2 className="font-heading text-lg font-black text-[#1E2D3B]">{p.name} sessions this year</h2>
          <p className="mt-1 text-sm text-gray-600">{tier.name} includes {tier.sessions} teaching sessions.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {slots.map((q, i) => (
              <li key={q} className="rounded-xl bg-[#F5F3EF] p-3 text-sm">
                <p className="font-bold text-[#1E2D3B]">{q}</p>
                <p className="text-gray-600">{i === 0 ? p.session.title : "Topic picked with you"}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <DemoBar tier={tier} page="session" />
    </DemoPortalFrame>
  );
}
