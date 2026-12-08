import type { Metadata } from "next";
import Link from "next/link";
import { SEMINAR_CONFIG, SEMINAR_HOST_ADDONS, SEMINAR_HOST_TIERS } from "@/config/seminars";
import { formatMoney } from "@/lib/seminars/format";
import { listSeminars } from "@/lib/seminars/queries";
import { addonPrice, ADDON_IDS, fullLaunchSoldOut, isTierId, TIER_IDS, tierPrice } from "@/lib/seminars/host-pricing";
import { fullLaunchSoldThisMonth, isProHost } from "@/lib/seminars/host-access";
import { createServerSupabase } from "@/lib/supabase-server";
import { boardTotals, networkReach } from "@/lib/seminars/network";
import { sampleFullLaunchTimeline, tierIncludes, type PromotionItemKey } from "@/lib/seminars/promotion";
import { previewPagesEnabled } from "@/lib/seminars/preview";
import { RoiCalculator } from "@/components/seminars/RoiCalculator";
import { BarChart3, CalendarClock, Check, MapPinned, MousePointerClick, Minus } from "lucide-react";
import { AddonButton, HostInterestForm, PackageButton, ResumeCheckout } from "./interest-form";

export const metadata: Metadata = {
  title: "Host a seminar | NeuroChiro",
  description: "List a chiropractic seminar on NeuroChiro. Listed $99, Boost $399, Full Launch $999, or Host Partner $1,490 a year.",
  alternates: { canonical: "https://www.neurochiro.co/seminars/host" },
};

export const dynamic = "force-dynamic";

const usd = (amount: number) => formatMoney(amount, "USD");

const COMPARE_ROWS: [PromotionItemKey, string][] = [
  ["event_page", "Event page on neurochiro.co"],
  ["tracked_link", "Tracked registration link"],
  ["story_roundup", "Weekly \"Seminars coming up\" story roundup"],
  ["post_event_report", "Post-event report: views and registrations"],
  ["featured_spot", "30 days in a featured spot"],
  ["ig_post_stories", "Instagram post and stories"],
  ["member_email_mention", "Mention in the member email"],
  ["reel", "Reel"],
  ["ig_live", "Instagram Live or interview"],
  ["dedicated_email", "Dedicated member email"],
];

export default async function HostPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const [upcoming, pastEvents, reach, totals] = await Promise.all([
    listSeminars({}),
    listSeminars({ past: true }),
    networkReach(null),
    boardTotals(),
  ]);
  const example = upcoming[0];
  const hostNames = [...new Set([...upcoming, ...pastEvents].map((seminar) => seminar.title.split(/\s+[|:]\s+|,\s+/)[0].trim()))].slice(0, 8);
  const showSample = previewPagesEnabled();
  const sampleTimeline = sampleFullLaunchTimeline();
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  const [isPro, fullLaunchSold] = await Promise.all([
    user ? isProHost(user.id) : Promise.resolve(false),
    fullLaunchSoldThisMonth(),
  ]);
  const soldOut = fullLaunchSoldOut(fullLaunchSold);
  const resumePackage = isTierId(query.pkg) ? query.pkg : null;
  const resumeReady = resumePackage ? Boolean(tierPrice(resumePackage, isPro).priceId) && !(resumePackage === "full_launch" && soldOut) : false;

  return (
    <main data-nc-seminars="ready" className="min-h-dvh bg-neuro-cream px-5 pb-20 pt-28">
      <div className="mx-auto max-w-6xl">
        <section className="relative overflow-hidden rounded-[2rem] bg-neuro-navy px-6 py-10 text-white md:px-10 md:py-14">
          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-neuro-orange-ink/25 blur-3xl" aria-hidden />
          <p className="relative text-xs font-black uppercase tracking-widest text-neuro-orange">For seminar hosts</p>
          <h1 className="relative mt-3 max-w-3xl text-4xl font-black leading-[1.05] tracking-tight text-white md:text-6xl">Put your seminar in front of nervous system chiropractors. Then see exactly what it did.</h1>
          <p className="relative mt-4 max-w-2xl text-lg text-white/75">Most event listings are a link and a hope. Every NeuroChiro listing comes with a tracked registration link, a promotion calendar with real dates, and a report with views and registrations. Every seminar is reviewed before it goes live.</p>
          <div className="relative mt-6 flex flex-wrap gap-3">
            <a href="#tiers" className="inline-flex min-h-12 items-center rounded-2xl bg-neuro-orange-ink px-6 text-base font-black text-white">See tiers</a>
            <Link href="/seminars/example" className="inline-flex min-h-12 items-center rounded-2xl border border-white/20 px-6 text-base font-black text-white">See what your listing looks like</Link>
            <a href="#roi" className="inline-flex min-h-12 items-center rounded-2xl border border-white/20 px-6 text-base font-black text-white">Run your numbers</a>
            {showSample ? <Link href="/seminars/preview/balance-2027/host" className="inline-flex min-h-12 items-center rounded-2xl border border-white/20 px-6 text-base font-black text-white">See a sample host dashboard</Link> : null}
          </div>
          <dl className="relative mt-8 grid gap-3 sm:grid-cols-3">
            {reach.total != null ? <div className="rounded-2xl bg-white/10 p-4"><dt className="text-xs font-bold uppercase tracking-widest text-white/60">Doctors in the directory</dt><dd className="mt-1 text-3xl font-black text-white">{reach.total.toLocaleString("en-US")}</dd></div> : null}
            {totals.registerClicks != null && totals.registerClicks > 0 ? <div className="rounded-2xl bg-white/10 p-4"><dt className="text-xs font-bold uppercase tracking-widest text-white/60">Tracked Register clicks sent to hosts</dt><dd className="mt-1 text-3xl font-black text-white">{totals.registerClicks.toLocaleString("en-US")}</dd></div> : null}
            {totals.publishedEvents != null ? <div className="rounded-2xl bg-white/10 p-4"><dt className="text-xs font-bold uppercase tracking-widest text-white/60">Seminars listed</dt><dd className="mt-1 text-3xl font-black text-white">{totals.publishedEvents}</dd></div> : null}
          </dl>
          <p className="relative mt-3 text-xs text-white/50">Live counts from NeuroChiro today.{upcoming.length > 0 ? ` ${upcoming.length} upcoming ${upcoming.length === 1 ? "event is" : "events are"} on the board now.` : ""}</p>
        </section>
        {query.canceled ? <p className="mt-4 text-sm font-bold text-neuro-navy">Checkout canceled.</p> : null}
        {user && resumePackage && resumeReady ? <ResumeCheckout packageId={resumePackage} /> : null}

        <section className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: <MousePointerClick className="h-6 w-6" aria-hidden />, title: "A tracked Register link", body: "Every click from our pages, stories, and emails is counted. You see what NeuroChiro actually sent you." },
            { icon: <CalendarClock className="h-6 w-6" aria-hidden />, title: "A promotion calendar", body: "You see the date each story, post, email, Reel, and Live goes out, counted back from your start date." },
            { icon: <BarChart3 className="h-6 w-6" aria-hidden />, title: "A host dashboard", body: "Views, Register clicks, and reminder signups while you sell, and a post-event report when it is over." },
            { icon: <MapPinned className="h-6 w-6" aria-hidden />, title: "Interest by state", body: "See where the signed-in doctors clicking Register practice, so you know where your next city should be." },
          ].map((card) => (
            <div key={card.title} className="rounded-3xl bg-white p-5 ring-1 ring-black/5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neuro-orange-ink/10 text-neuro-orange-ink">{card.icon}</span>
              <h2 className="mt-3 text-lg font-black text-neuro-navy">{card.title}</h2>
              <p className="mt-1 text-sm text-gray-600">{card.body}</p>
            </div>
          ))}
        </section>

        <h2 id="tiers" className="mt-14 scroll-mt-28 text-3xl font-black text-neuro-navy">Pick your tier</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {TIER_IDS.map((tierId) => {
            const tier = SEMINAR_HOST_TIERS[tierId];
            const price = tierPrice(tierId, isPro);
            const recommended = tierId === SEMINAR_CONFIG.recommendedTier;
            const tierSoldOut = tierId === "full_launch" && soldOut;
            const per = tier.mode === "subscription" ? " / year" : " per seminar";
            return (
              <article
                key={tierId}
                className={`relative flex flex-col rounded-3xl bg-white p-5 ${recommended ? "ring-4 ring-neuro-orange-ink shadow-lg" : "border border-black/5"}`}
              >
                {recommended ? (
                  <span className="absolute -top-3 left-5 rounded-full bg-neuro-orange-ink px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">Recommended</span>
                ) : null}
                <h2 className="text-xl font-black text-neuro-navy">{tier.name}</h2>
                <p className="mt-1 text-sm text-gray-600">{tier.blurb}</p>
                <p className="mt-3 text-3xl font-black text-neuro-orange-ink">
                  {usd(price.amountUsd)}
                  <span className="text-sm font-bold text-gray-500">{per}</span>
                </p>
                {price.memberPrice ? (
                  <p className="text-xs font-bold text-neuro-navy">Pro member price. Regular {usd(tier.priceUsd)}.</p>
                ) : tier.memberPriceUsd != null ? (
                  <p className="text-xs text-gray-500">Pro members pay {usd(tier.memberPriceUsd)}.</p>
                ) : null}
                {tierId === "full_launch" ? (
                  <p className="mt-1 text-xs font-bold text-neuro-navy">{tierSoldOut ? "Sold out this month." : `Only ${SEMINAR_HOST_TIERS.full_launch.monthlyCap} a month.`}</p>
                ) : null}
                <ul className="mt-4 flex-1 space-y-2 text-sm text-gray-700">
                  {tier.includes.map((item) => (
                    <li key={item} className="flex gap-2"><span aria-hidden className="font-black text-neuro-orange-ink">+</span><span>{item}</span></li>
                  ))}
                </ul>
                <div className="mt-5">
                  <PackageButton
                    packageId={tierId}
                    label={tierSoldOut ? "Sold out this month" : `Choose ${tier.name}`}
                    enabled={Boolean(price.priceId) && !tierSoldOut}
                    soldOut={tierSoldOut}
                    loggedIn={Boolean(user)}
                    primary={recommended}
                  />
                </div>
              </article>
            );
          })}
        </div>

        <section id="add-ons" className="mt-10 rounded-3xl bg-white p-6">
          <h2 className="text-2xl font-black text-neuro-navy">Add-ons</h2>
          <p className="mt-1 text-sm text-gray-600">Add to any listing. We will match it to your seminar.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ADDON_IDS.map((addonId) => {
              const addon = SEMINAR_HOST_ADDONS[addonId];
              const price = addonPrice(addonId);
              return (
                <div key={addonId} className="flex flex-col rounded-2xl border border-black/5 p-4">
                  <p className="font-black text-neuro-navy">{addon.name}</p>
                  <p className="mt-1 text-2xl font-black text-neuro-orange-ink">{usd(addon.priceUsd)}</p>
                  <div className="mt-3 flex-1" />
                  <AddonButton addonId={addonId} enabled={Boolean(price.priceId)} loggedIn={Boolean(user)} />
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-10 overflow-x-auto rounded-3xl bg-white p-6 ring-1 ring-black/5">
          <h2 className="text-2xl font-black text-neuro-navy">Compare what you get</h2>
          <table className="mt-4 w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-neuro-navy">
                <th className="py-3 pr-4 font-black">Included</th>
                {(["listed", "boost", "full_launch"] as const).map((tierId) => <th key={tierId} className="px-3 py-3 text-center font-black">{SEMINAR_HOST_TIERS[tierId].name}<br /><span className="font-bold text-neuro-orange-ink">{usd(SEMINAR_HOST_TIERS[tierId].priceUsd)}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map(([key, label]) => (
                <tr key={key} className="border-b border-black/5">
                  <td className="py-3 pr-4 text-gray-700">{label}</td>
                  {(["listed", "boost", "full_launch"] as const).map((tierId) => (
                    <td key={tierId} className="px-3 py-3 text-center">
                      {tierIncludes(tierId, key) ? <Check className="mx-auto h-5 w-5 text-neuro-orange-ink" aria-label="Included" /> : <Minus className="mx-auto h-5 w-5 text-gray-300" aria-label="Not included" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-gray-500">Host Partner ({usd(SEMINAR_HOST_TIERS.host_partner.priceUsd)} a year) covers {SEMINAR_HOST_TIERS.host_partner.listings} listings plus {SEMINAR_HOST_TIERS.host_partner.boosts} Boosts.</p>
        </section>

        <section id="roi" className="mt-10 scroll-mt-28">
          <h2 className="text-2xl font-black text-neuro-navy">Run your numbers</h2>
          <p className="mt-1 text-sm text-gray-600">Put in your ticket price. See how many registrations pay for the tier.</p>
          <div className="mt-4">
            <RoiCalculator tiers={TIER_IDS.filter((tierId) => tierId !== "host_partner").map((tierId) => ({ id: tierId, name: SEMINAR_HOST_TIERS[tierId].name, priceUsd: SEMINAR_HOST_TIERS[tierId].priceUsd }))} defaultTier="boost" />
          </div>
        </section>

        <section className="mt-10 rounded-3xl bg-white p-6 ring-1 ring-black/5">
          <h2 className="text-2xl font-black text-neuro-navy">What a Full Launch calendar looks like</h2>
          <p className="mt-1 text-sm text-gray-600">Example for an event 6 weeks from today. Your dashboard shows your real dates.</p>
          <ol className="mt-5 grid gap-3 md:grid-cols-2">
            {sampleTimeline.map((entry) => (
              <li key={`${entry.key}-${entry.date}`} className="flex gap-3 rounded-2xl bg-neuro-cream p-4">
                <span className="w-24 shrink-0 text-xs font-black uppercase tracking-widest text-neuro-orange-ink">{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${entry.date}T12:00:00Z`))}</span>
                <span><span className="font-bold text-neuro-navy">{entry.label}</span><br /><span className="text-xs text-gray-500">{entry.channel}</span></span>
              </li>
            ))}
          </ol>
        </section>

        {hostNames.length ? (
          <section className="mt-10">
            <h2 className="text-xl font-black text-neuro-navy">Seminars that have listed with us</h2>
            <ul className="mt-3 flex flex-wrap gap-2">{hostNames.map((name) => <li key={name} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-neuro-navy ring-1 ring-black/5">{name}</li>)}</ul>
          </section>
        ) : null}

        {example ? (
          <p className="mt-8 text-sm text-gray-600">A live page looks like <Link className="font-bold text-neuro-orange-ink" href={`/seminars/${example.slug}`}>{example.title}</Link>.</p>
        ) : null}

        <section className="mt-10 flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-black/5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-black text-neuro-navy">See what your listing looks like</h2>
            <p className="mt-1 max-w-2xl text-sm text-gray-600">Open a full sample listing: hero, schedule, speakers, CE credit, location map, featured placement, and the promotion calendar. It is a sample and cannot be registered for.</p>
          </div>
          <Link href="/seminars/example" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-2xl bg-neuro-navy px-6 text-base font-black text-white">See an example listing</Link>
        </section>

        <section className="mt-10 grid gap-8 rounded-3xl bg-white p-6 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-black text-neuro-navy">Apply to host</h2>
            <p className="mt-2 text-sm text-gray-600">Not ready to pay yet? Apply and we will set your listing up with you. Logged-in doctors can also start a draft from the seminar dashboard. Drafts stay in review until we approve them.</p>
            {user ? <Link href="/doctor/seminars" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white">Open your seminars</Link> : null}
          </div>
          <HostInterestForm />
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-black text-neuro-navy">FAQ</h2>
          <p className="mt-3 text-sm text-gray-700"><b>Who can host?</b> NeuroChiro members and approved organizations such as MLS, Dynamic Essentials, and IN8.</p>
          <p className="mt-2 text-sm text-gray-700"><b>Do Pro members host free?</b> No. Pro members get 50% off Listed ({usd(SEMINAR_HOST_TIERS.listed.memberPriceUsd)}) and {usd(SEMINAR_HOST_TIERS.boost.priceUsd - SEMINAR_HOST_TIERS.boost.memberPriceUsd)} off Boost. Members also keep {SEMINAR_CONFIG.defaultMemberDiscountPct}% off registration when they attend.</p>
          <p className="mt-2 text-sm text-gray-700"><b>Why is Full Launch capped?</b> Each one gets a Reel, an Instagram Live or interview, and a dedicated email. We only take 2 a month so each one gets real attention.</p>
          <p className="mt-2 text-sm text-gray-700"><b>What does Host Partner cover?</b> Up to {SEMINAR_HOST_TIERS.host_partner.listings} Listed seminars and {SEMINAR_HOST_TIERS.host_partner.boosts} Boosts in 12 months, billed yearly.</p>
        </section>
      </div>
    </main>
  );
}
