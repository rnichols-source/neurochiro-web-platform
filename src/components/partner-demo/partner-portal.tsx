"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BarChart3, BookOpen, CalendarDays, CheckCircle2, Download, Eye, FileText, Gift, Home, Lock, MessageSquare, MousePointerClick,
  Palette, Phone, Send, Sparkles, Star, Ticket, Users, Video,
} from "lucide-react";
import { socialDisclosure } from "@/lib/synapse/disclosure";
import {
  demoHref, PORTAL_DOCTORS, PORTAL_FEATURES, PORTAL_FEED, PORTAL_SECTIONS, PORTAL_STATS, SUMMIT, tierByKey, type PortalSectionKey,
} from "@/lib/partner-demo/data";

const ICONS: Record<PortalSectionKey, React.ComponentType<{ className?: string }>> = {
  home: Home, doctors: Users, sessions: Video, offer: Gift, features: CalendarDays, assets: Palette, library: BookOpen, report: BarChart3,
};

export const portalHref = (key: PortalSectionKey) => (key === "home" ? "/partners/demo/partner-portal" : `/partners/demo/partner-portal/${key}`);

function Preview() {
  return <span className="ml-2 inline-flex items-center rounded-full bg-[#EFE5F5] px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#5C3473]">Preview</span>;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[#ECE8E1] bg-white p-5 ${className}`}>{children}</section>;
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="font-heading text-lg font-black text-[#1E2D3B]">{children}</h2>;
}

function MemberSide({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-dashed border-[#D66829] px-3 text-sm font-bold text-[#B4501A]" data-member-side>
      <Eye className="h-4 w-4" /> {label}
    </Link>
  );
}

export default function PartnerPortal({ section }: { section: PortalSectionKey }) {
  const info = PORTAL_SECTIONS.find((s) => s.key === section)!;
  const i = PORTAL_SECTIONS.findIndex((s) => s.key === section);
  const next = PORTAL_SECTIONS[i + 1];
  const prev = PORTAL_SECTIONS[i - 1];

  return (
    <div className="min-h-dvh bg-[#F5F3EF] text-[#15202B]" data-demo-page={`partner-portal-${section}`}>
      <div className="flex min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-[#1E2D3B] px-4 py-6 text-white lg:flex">
          <div className="mb-6 flex items-center gap-2.5 px-2">
            <span className="grid h-[38px] w-[38px] place-items-center rounded-xl bg-white">
              <img src="/logo-mark.png" alt="" className="h-[30px] w-[30px] object-contain" />
            </span>
            <span>
              <span className="block text-[14px] font-extrabold tracking-[0.08em]">NEUROCHIRO</span>
              <span className="block text-[12px] font-extrabold tracking-[0.08em] text-[#F4A86F]">PARTNER PORTAL</span>
            </span>
          </div>
          <nav className="flex flex-1 flex-col gap-1" aria-label="Partner portal (example)">
            {PORTAL_SECTIONS.map((s) => {
              const Icon = ICONS[s.key];
              const on = s.key === section;
              return (
                <Link key={s.key} href={portalHref(s.key)} aria-current={on ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-bold ${on ? "bg-white text-[#1E2D3B]" : "text-white/80 hover:bg-white/10"}`}>
                  <Icon className={`h-5 w-5 ${on ? "text-[#D66829]" : ""}`} />
                  {s.label}
                </Link>
              );
            })}
          </nav>
          <div className="rounded-2xl bg-white/10 p-3 text-xs" data-demo-card="upgrade">
            <p className="font-black uppercase tracking-widest text-[#F4A86F]">Optional extra: Category Lock</p>
            <p className="mt-1 text-white/80">Be the only partner in one narrow product lane for 12 months.</p>
            <Link href={demoHref("category-lock", "partner-page")} className="mt-2 inline-flex min-h-11 items-center font-bold text-white underline">See what unlocks</Link>
          </div>
          <div className="mt-4 flex items-center gap-2.5 border-t border-white/10 pt-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#D66829] text-sm font-extrabold">SS</span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-extrabold">{SUMMIT.name}</p>
              <p className="truncate text-[12px] text-white/60">NeuroChiro Partner · example</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#ECE8E1] bg-white/95 px-5 py-3 backdrop-blur lg:px-10">
            <p className="text-[15px] font-extrabold">{info.label}{info.status === "preview" ? <Preview /> : null}</p>
            <span className="inline-flex items-center rounded-full bg-[#FCEBDF] px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#8C3A12]">Example · fake numbers</span>
          </div>
          <div className="flex gap-2 overflow-x-auto border-b border-[#ECE8E1] bg-white px-4 py-2 lg:hidden">
            {PORTAL_SECTIONS.map((s) => (
              <Link key={s.key} href={portalHref(s.key)} className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold ${s.key === section ? "bg-[#1E2D3B] text-white" : "bg-[#F5F3EF]"}`}>{s.label}</Link>
            ))}
          </div>
          <main data-demo-portal-main className="mx-auto max-w-5xl space-y-6 px-5 pb-60 pt-6 lg:px-10 lg:pb-44">
            {section === "home" ? <HomeView /> : null}
            {section === "doctors" ? <DoctorsView /> : null}
            {section === "sessions" ? <SessionsView /> : null}
            {section === "offer" ? <OfferView /> : null}
            {section === "features" ? <FeaturesView /> : null}
            {section === "assets" ? <AssetsView /> : null}
            {section === "library" ? <LibraryView /> : null}
            {section === "report" ? <ReportView /> : null}
          </main>
        </div>
      </div>

      <div data-demo-bar className="fixed inset-x-0 bottom-0 z-[60] border-t-4 border-[#D66829] bg-[#1E2D3B] px-4 py-3 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 lg:flex-row lg:items-center lg:gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#F4A86F]">Example partner portal · What the partner sees · Summit Supplements is made up</p>
            <p className="mt-1 text-sm leading-snug text-white/90">{info.say}</p>
          </div>
          <nav className="flex shrink-0 flex-wrap items-center gap-2 text-sm font-bold" aria-label="Walkthrough">
            <Link href="/partners/demo#partner-portal" className="inline-flex min-h-11 items-center rounded-xl bg-white/10 px-3">Walkthrough</Link>
            {prev ? <Link href={portalHref(prev.key)} className="inline-flex min-h-11 items-center rounded-xl bg-white/10 px-3">Back: {prev.label}</Link> : null}
            {next ? <Link href={portalHref(next.key)} className="inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-3">Next: {next.label}</Link> : null}
          </nav>
        </div>
      </div>
    </div>
  );
}

function HomeView() {
  const icons = { session: Video, claim: Ticket, question: MessageSquare, followup: Phone, feature: Star } as const;
  return (
    <>
      <div className="rounded-3xl bg-gradient-to-br from-[#1E2D3B] to-[#2C3E50] p-6 text-white">
        <p className="text-[10px] font-black uppercase tracking-widest text-[#F4A86F]">Good morning, Summit team</p>
        <h1 className="mt-1 font-heading text-3xl font-black text-white">23 member doctors raised a hand this month.</h1>
        <p className="mt-2 max-w-2xl text-white/80">6 are new this week. Your next live Zoom demo is Thursday, January 21 at 12 PM ET, and 64 doctors are registered.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={portalHref("doctors")} className="inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-4 text-sm font-bold">See who</Link>
          <Link href={portalHref("sessions")} className="inline-flex min-h-11 items-center rounded-xl bg-white/10 px-4 text-sm font-bold">Open your session</Link>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PORTAL_STATS.map((s) => (
          <div key={s.label} className="rounded-2xl border border-[#ECE8E1] bg-white p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">{s.label}</p>
            <p className="mt-1 text-3xl font-black text-[#1E2D3B]">{s.value}</p>
            <p className="mt-1 text-xs text-[#0A6159]">{s.delta}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <H2>Live connection feed</H2>
          <p className="mt-1 text-xs text-gray-500">Doctors are named only when they chose to share. Everything else is counted, not named.</p>
          <ul className="mt-4 space-y-3">
            {PORTAL_FEED.map((f) => {
              const Icon = icons[f.kind as keyof typeof icons];
              return (
                <li key={f.text} className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FCEBDF] text-[#B4501A]"><Icon className="h-4 w-4" /></span>
                  <div><p className="text-sm font-bold">{f.text}</p><p className="text-xs text-gray-500">{f.when}</p></div>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className="lg:col-span-2">
          <H2>How you reach doctors</H2>
          <ol className="mt-3 space-y-3 text-sm">
            {[
              { t: "Your partner page", d: "Public on neurochiro.co", href: demoHref("partner", "partner-page") },
              { t: "Member Discounts in the member portal", d: "Members reveal your code", href: demoHref("partner", "portal") },
              { t: "Your live Zoom demo", d: "Members register and watch", href: demoHref("partner", "session") },
              { t: "The Weekly Adjustment", d: "Dr. Ray's live show", href: demoHref("partner", "weekly-adjustment") },
            ].map((x, n) => (
              <li key={x.t}>
                <Link href={x.href} className="flex items-center gap-3 rounded-xl bg-[#F5F3EF] p-3 hover:bg-[#FCEBDF]">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1E2D3B] text-xs font-black text-white">{n + 1}</span>
                  <span><span className="block font-bold">{x.t}</span><span className="block text-xs text-gray-500">{x.d} · see member view</span></span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      <Card className="border-[#D66829]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Lock className="h-6 w-6 shrink-0 text-[#B4501A]" />
          <div className="flex-1">
            <p className="font-bold">Optional extra: Category Lock. Be the only partner in one narrow product lane for 12 months.</p>
            <p className="text-sm text-gray-600">From $15,000 a year. Examples include adjusting tables, scanning tech or AI reception software.</p>
          </div>
          <Link href={demoHref("category-lock", "partner-page")} className="inline-flex min-h-11 items-center rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white">See Category Lock</Link>
        </div>
      </Card>
    </>
  );
}

function DoctorsView() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Card className="bg-[#EFE5F5]">
        <p className="text-sm"><strong>You see a doctor by name only when they tick &ldquo;Share my name, practice and email with you so you can follow up.&rdquo;</strong> Everyone else shows up as an anonymous count, and NeuroChiro follows up with them. Doctor contact lists are never sold or shared.</p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-4">
        {[["Shared their name", "5"], ["Asked privately", "7"], ["Booked a call", "4"], ["Asked for a follow up", "6"]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-[#ECE8E1] bg-white p-4"><p className="text-[10px] font-black uppercase tracking-widest text-gray-500">{l}</p><p className="mt-1 text-2xl font-black">{v}</p></div>
        ))}
      </div>
      <Card>
        <H2>Doctors who chose to connect</H2>
        <ul className="mt-4 divide-y divide-[#ECE8E1]">
          {PORTAL_DOCTORS.map((d) => (
            <li key={d.name} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1E2D3B] text-sm font-black text-white">{d.name.replace("Dr. ", "").slice(0, 1)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{d.name} <span className="font-normal text-gray-500">· {d.office}, {d.place}</span></p>
                <p className="text-sm"><a href={`mailto:${d.email}`} onClick={(e) => e.preventDefault()} className="font-bold text-[#D66829]">{d.email}</a></p>
                <p className="text-sm"><span className="font-bold text-[#B4501A]">{d.action}</span> · {d.detail}</p>
                <p className="text-xs text-gray-500">{d.when} · <span className="font-bold text-green-700">Opted in to share name, practice and email</span></p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setSent(d.name)} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#1E2D3B] px-3 text-sm font-bold text-white"><Send className="h-4 w-4" /> Message</button>
                <button type="button" onClick={() => setSent(d.name)} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#F5F3EF] px-3 text-sm font-bold"><Phone className="h-4 w-4" /> Book a call</button>
              </div>
            </li>
          ))}
        </ul>
        {sent ? <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-700">Example only. Nothing was sent to {sent}. Messages go through the NeuroChiro portal, so doctors reply on their terms.</p> : null}
      </Card>
      <div className="flex flex-wrap gap-2">
        <MemberSide href={demoHref("partner", "partner-page")} label="Member side: where Dr. Priya asked her question" />
        <MemberSide href={demoHref("partner", "portal")} label="Member side: where doctors claim" />
      </div>
    </>
  );
}

function SessionsView() {
  const [posted, setPosted] = useState(false);
  const [title, setTitle] = useState("Patient home delivery in 10 minutes a week");
  return (
    <>
      <Card>
        <H2>1. Post a session</H2>
        <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setPosted(true); }}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-11 rounded-xl border px-3 text-sm sm:col-span-2" aria-label="Session title" />
          <input defaultValue="Thursday, April 22, 2027" className="min-h-11 rounded-xl border px-3 text-sm" aria-label="Date" />
          <input defaultValue="12:00 PM ET · 30 minutes" className="min-h-11 rounded-xl border px-3 text-sm" aria-label="Time" />
          <button type="submit" className="min-h-11 rounded-xl bg-[#D66829] px-4 text-sm font-bold text-white sm:col-span-2">Post to member portal</button>
        </form>
        {posted ? (
          <div className="mt-3 flex flex-col gap-2 rounded-xl bg-green-50 p-3 text-sm sm:flex-row sm:items-center">
            <p className="flex-1 font-bold text-green-700"><CheckCircle2 className="mr-1 inline h-4 w-4" /> Posted (example only, nothing was saved). Members see it in Member Discounts and Live demos.</p>
            <MemberSide href={demoHref("partner", "session")} label="2. See it as a member" />
          </div>
        ) : null}
      </Card>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <H2>3. Registrants: {SUMMIT.session.title}</H2>
          <span className="text-sm font-bold text-[#0A6159]">64 registered · Jan 21, 12 PM ET</span>
        </div>
        <ul className="mt-3 divide-y divide-[#ECE8E1]" id="registrants">
          {[
            { n: "Dr. Jamie Kessler", p: "Denver, CO", t: "Just now", you: true },
            { n: "Dr. Elena Ruiz", p: "Austin, TX", t: "2 hr ago" },
            { n: "Dr. Sam Walsh", p: "Columbus, OH", t: "Yesterday" },
          ].map((r) => (
            <li key={r.n} className={`flex items-center gap-3 py-3 ${r.you ? "rounded-xl bg-[#FCEBDF] px-3" : ""}`}>
              <Users className="h-4 w-4 text-[#B4501A]" />
              <p className="flex-1 text-sm"><strong>{r.n}</strong>, {r.p}{r.you ? " · the member you just watched register" : ""}</p>
              <span className="text-xs text-gray-500">{r.t}</span>
            </li>
          ))}
          <li className="py-3 text-sm text-gray-500">+ 61 more. Doctors who did not opt in are counted, not named.</li>
        </ul>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <H2>Last session results</H2>
          <p className="text-xs text-gray-500">Example past session</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["Registered", "71"], ["Attended live", "44"], ["Replay views", "52"]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-[#F5F3EF] p-3"><p className="text-2xl font-black">{v}</p><p className="text-[10px] font-bold uppercase text-gray-500">{l}</p></div>
            ))}
          </div>
          <p className="mt-3 text-sm">Average watch time 24 of 30 minutes.</p>
        </Card>
        <Card>
          <H2>Follow up requests <Preview /></H2>
          <p className="mt-1 text-sm text-gray-600">Doctors who tapped &ldquo;I want a follow up&rdquo; after the session.</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="rounded-xl bg-[#F5F3EF] p-3"><strong>Dr. Marcus Tate</strong>, Tampa, FL · wants pricing for 3 products</li>
            <li className="rounded-xl bg-[#F5F3EF] p-3"><strong>Dr. Sam Walsh</strong>, Columbus, OH · wants a call with your clinical team</li>
          </ul>
          <Link href={portalHref("doctors")} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#B4501A]">Open in Doctor connections</Link>
        </Card>
      </div>
    </>
  );
}

function OfferView() {
  const [title, setTitle] = useState(SUMMIT.perkTitle);
  const [code, setCode] = useState(SUMMIT.code);
  const [live, setLive] = useState(true);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <H2>Your member perk</H2>
        <label className="mt-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Offer</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border px-3 text-sm" />
        <label className="mt-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Code (members only, never on the public page)</label>
        <input value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border px-3 font-mono text-sm" />
        <label className="mt-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Tracking link</label>
        <p className="mt-1 rounded-xl bg-[#F5F3EF] p-3 font-mono text-sm">{SUMMIT.trackingLink}</p>
        <div className="mt-4 flex items-center gap-3">
          <button type="button" onClick={() => setLive((v) => !v)} className={`min-h-11 rounded-xl px-4 text-sm font-bold ${live ? "bg-[#0E857A] text-white" : "bg-gray-200"}`}>{live ? "Live" : "Paused"}</button>
          <p className="text-xs text-gray-500">Example only. Changes here are not saved.</p>
        </div>
      </Card>
      <div className="space-y-4">
        <Card>
          <p className="text-[10px] font-black uppercase tracking-widest text-[#D66829]">Preview: what members see</p>
          <h3 className="mt-1 font-heading text-lg font-black">{SUMMIT.name}</h3>
          <p className="font-bold">{title}</p>
          <p className="mt-1 text-sm text-gray-600">{SUMMIT.perkDetail}</p>
          <p className="mt-3 rounded-xl bg-[#F5F3EF] p-3 font-mono text-sm">{live ? code : "Paused"}</p>
        </Card>
        <Card>
          <H2>Claims this month</H2>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["Codes revealed", "86"], ["Savings logged", "$9,860"], ["Rating", "4.7"]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-[#F5F3EF] p-3"><p className="text-xl font-black">{v}</p><p className="text-[10px] font-bold uppercase text-gray-500">{l}</p></div>
            ))}
          </div>
        </Card>
        <MemberSide href={demoHref("partner", "portal")} label="Member side: claim this perk" />
      </div>
    </div>
  );
}

function FeaturesView() {
  return (
    <>
      <Card>
        <H2>Your year in front of doctors</H2>
        <p className="mt-1 text-sm text-gray-600">Included items come with NeuroChiro Partner. Optional extras are on the pricing page. Preview items are ideas we are testing.</p>
        <ul className="mt-4 space-y-2">
          {PORTAL_FEATURES.map((f) => (
            <li key={f.what} className="flex flex-col gap-1 rounded-xl bg-[#F5F3EF] p-3 sm:flex-row sm:items-center sm:gap-4">
              <span className="w-32 shrink-0 text-sm font-black text-[#B4501A]">{f.date}</span>
              <span className="flex-1"><span className="block font-bold">{f.what}</span><span className="block text-xs text-gray-500">{f.where}</span></span>
              {f.status === "Preview" ? <Preview /> : (
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-widest ${f.status === "Included" ? "bg-[#DCF1EE] text-[#0A6159]" : "bg-[#E2ECF8] text-[#1F4F8C]"}`}>{f.status}</span>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <MemberSide href={demoHref("partner", "weekly-adjustment")} label="Member side: your Weekly Adjustment guest spot" />
    </>
  );
}

function AssetsView() {
  const tier = tierByKey("partner")!;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { t: "NeuroChiro Partner badge", d: "For your site and emails", icon: Star },
          { t: "Doctor-Tested badge", d: "Unlocked after your doctor trial", icon: CheckCircle2 },
          { t: "Co-branded session slide", d: "For your own channels", icon: Sparkles },
        ].map((a) => (
          <Card key={a.t}>
            <a.icon className="h-8 w-8 text-[#D66829]" />
            <p className="mt-2 font-bold">{a.t}</p>
            <p className="text-sm text-gray-600">{a.d}</p>
            <button type="button" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#F5F3EF] px-3 text-sm font-bold"><Download className="h-4 w-4" /> Download (example)</button>
          </Card>
        ))}
      </div>
      <Card>
        <H2>Ready-to-post captions</H2>
        <div className="mt-3 rounded-xl bg-[#F5F3EF] p-4 text-sm">
          <p>We are now a NeuroChiro partner. Member doctors get {SUMMIT.perkTitle.toLowerCase()} in their NeuroChiro portal. Join our live Zoom demo on {SUMMIT.session.when}.</p>
          <p className="mt-2 text-xs text-gray-500">{socialDisclosure(SUMMIT.name)}</p>
        </div>
        <p className="mt-2 text-xs text-gray-500">Every asset carries the paid partnership label. Package: {tier.name}.</p>
      </Card>
    </>
  );
}

function LibraryView() {
  const [pushed, setPushed] = useState<string | null>(null);
  const items = [
    { t: SUMMIT.article.title, k: "Article", where: "Your page and Member Discounts", icon: FileText },
    { t: "Replay: " + SUMMIT.session.title, k: "Demo replay", where: "Live demos and your page", icon: Video },
    { t: "Office ordering guide (PDF)", k: "Resource", where: "Your page", icon: BookOpen },
  ];
  return (
    <Card>
      <H2>Resources members can open</H2>
      <ul className="mt-4 divide-y divide-[#ECE8E1]">
        {items.map((x) => (
          <li key={x.t} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
            <x.icon className="h-5 w-5 text-[#B4501A]" />
            <div className="flex-1"><p className="font-bold">{x.t}</p><p className="text-xs text-gray-500">{x.k} · shows on {x.where}</p></div>
            <button type="button" onClick={() => setPushed(x.t)} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#1E2D3B] px-3 text-sm font-bold text-white"><MousePointerClick className="h-4 w-4" /> Share with members</button>
          </li>
        ))}
      </ul>
      {pushed ? <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-700">Example only. &ldquo;{pushed}&rdquo; was not sent. NeuroChiro reviews every item before members see it.</p> : null}
      <div className="mt-4"><MemberSide href={`${demoHref("partner", "partner-page")}#behind-the-product`} label="Member side: Articles and Resources on your page" /></div>
    </Card>
  );
}

function ReportView() {
  return (
    <>
      <Card>
        <H2>This month <Preview /></H2>
        <p className="text-xs text-gray-500">January 2027 · example numbers</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {[["Your fee", "$500"], ["Tracked clicks", "412"], ["Doctor requests", "23"], ["Doctors engaged", "128"]].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-[#F5F3EF] p-4"><p className="text-[10px] font-black uppercase tracking-widest text-gray-500">{l}</p><p className="mt-1 text-2xl font-black">{v}</p></div>
          ))}
        </div>
        <p className="mt-4 text-sm">Example numbers only. Your quarterly report shows clicks and doctor requests from your tracking link.</p>
      </Card>
      <Card>
        <H2>Quarterly results report</H2>
        <p className="mt-1 text-sm text-gray-600">Included with NeuroChiro Partner. Clicks and doctor requests from your tracking link, every quarter.</p>
        <Link href={demoHref("partner", "report")} className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white">Open the Q1 report</Link>
      </Card>
    </>
  );
}
