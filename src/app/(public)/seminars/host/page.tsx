import type { Metadata } from "next";
import Link from "next/link";
import { SEMINAR_CONFIG, SEMINAR_HOST_ADDONS, SEMINAR_HOST_TIERS } from "@/config/seminars";
import { formatMoney } from "@/lib/seminars/format";
import { listSeminars } from "@/lib/seminars/queries";
import { addonPrice, ADDON_IDS, foundingEligible, foundingWindowOpen, fullLaunchSoldOut, isTierId, TIER_IDS, tierPrice } from "@/lib/seminars/host-pricing";
import { fullLaunchSoldThisMonth, isProHost, priorPackageCount } from "@/lib/seminars/host-access";
import { createServerSupabase } from "@/lib/supabase-server";
import { AddonButton, FoundingClaim, HostInterestForm, PackageButton, ResumeCheckout } from "./interest-form";

export const metadata: Metadata = {
  title: "Host a seminar | NeuroChiro",
  description: "List a chiropractic seminar on NeuroChiro. Listed $99, Boost $399, Full Launch $999, or Host Partner $1,490 a year. Founding hosts list their first seminar free through March 31, 2027.",
  alternates: { canonical: "https://www.neurochiro.co/seminars/host" },
};

export const dynamic = "force-dynamic";

const usd = (amount: number) => formatMoney(amount, "USD");

export default async function HostPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const upcoming = await listSeminars({});
  const example = upcoming[0];
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  const [isPro, priorPackages, fullLaunchSold] = await Promise.all([
    user ? isProHost(user.id) : Promise.resolve(false),
    user ? priorPackageCount(user.id) : Promise.resolve(0),
    fullLaunchSoldThisMonth(),
  ]);
  const foundingOpen = foundingWindowOpen();
  const founding = foundingOpen && (!user || foundingEligible({ priorPackages }));
  const soldOut = fullLaunchSoldOut(fullLaunchSold);
  const resumePackage = isTierId(query.pkg) ? query.pkg : null;
  const resumeReady = resumePackage ? Boolean(tierPrice(resumePackage, isPro).priceId) && !(resumePackage === "full_launch" && soldOut) : false;

  return (
    <main data-nc-seminars="ready" className="min-h-dvh bg-neuro-cream px-5 pb-20 pt-28">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Host</p>
        <h1 className="mt-2 text-4xl font-black text-neuro-navy">Put your seminar in front of nervous system chiropractors</h1>
        <p className="mt-3 max-w-2xl text-gray-600">A listing gets you on the board. Promotion puts you in front of our Instagram audience, our member emails, and our student channels. Every seminar is reviewed before it goes live. {upcoming.length} upcoming events are on the board now.</p>
        {query.canceled ? <p className="mt-4 text-sm font-bold text-neuro-navy">Checkout canceled.</p> : null}
        {user && resumePackage && resumeReady ? <ResumeCheckout packageId={resumePackage} /> : null}

        {foundingOpen ? (
          <section className="mt-6 rounded-3xl border-2 border-neuro-orange-ink bg-white p-5">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Founding hosts</p>
            <h2 className="mt-1 text-xl font-black text-neuro-navy">Your first listing is free through March 31, 2027</h2>
            <p className="mt-2 text-sm text-gray-600">New hosts get their first Listed seminar at no charge. We set it up with you. Want more reach? Boost or Full Launch can be added any time.</p>
            <FoundingClaim eligible={founding} loggedIn={Boolean(user)} autoStart={query.pkg === "founding"} />
          </section>
        ) : null}

        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                {tierId === "listed" && founding ? <p className="mt-1 text-xs font-bold text-neuro-orange-ink">Free for founding hosts through Mar 31, 2027.</p> : null}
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

        {example ? (
          <p className="mt-8 text-sm text-gray-600">A live page looks like <Link className="font-bold text-neuro-orange-ink" href={`/seminars/${example.slug}`}>{example.title}</Link>.</p>
        ) : null}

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
          <p className="mt-2 text-sm text-gray-700"><b>What is the founding offer?</b> A host&apos;s first Listed seminar is free through March 31, 2027.</p>
          <p className="mt-2 text-sm text-gray-700"><b>Why is Full Launch capped?</b> Each one gets a Reel, an Instagram Live or interview, and a dedicated email. We only take 2 a month so each one gets real attention.</p>
          <p className="mt-2 text-sm text-gray-700"><b>What does Host Partner cover?</b> Up to {SEMINAR_HOST_TIERS.host_partner.listings} Listed seminars and {SEMINAR_HOST_TIERS.host_partner.boosts} Boosts in 12 months, billed yearly.</p>
        </section>
      </div>
    </main>
  );
}
