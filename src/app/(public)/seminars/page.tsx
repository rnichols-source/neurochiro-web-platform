import type { Metadata } from "next";
import Link from "next/link";
import { SEMINAR_CONFIG } from "@/config/seminars";
import { listSeminars } from "@/lib/seminars/queries";
import { formatMoney, monthKey, monthLabel } from "@/lib/seminars/format";
import { seminarMapPin } from "@/lib/seminars/map-pins";
import { itemListJsonLd } from "@/lib/seminars/jsonld";
import { SeminarCard } from "@/components/seminars/SeminarCard";
import LeadCaptureInline from "@/components/leads/LeadCaptureInline";
import { exampleListing, EXAMPLE_LISTING_PATH } from "@/lib/seminars/fixtures/example-listing";
import { Check } from "lucide-react";
import { Countdown } from "./countdown";
import { FilterSheet } from "./filter-sheet";
import { MapHover } from "./map-hover";
import { SeminarMap } from "./seminar-map";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Seminars | NeuroChiro",
  description: "A reviewed calendar of chiropractic seminars for nervous system chiropractors and students: adjusting, neurology, communication, pediatrics, and practice growth, with CE hours, dates, and prices up front.",
  alternates: { canonical: "https://www.neurochiro.co/seminars" },
  openGraph: {
    title: "NeuroChiro Seminars",
    description: "Browse upcoming seminars and open a registration page for each event.",
    url: "https://www.neurochiro.co/seminars",
  },
};

const TOPIC_LABELS: Record<string, string> = {
  adjusting: "Adjusting",
  communication: "Communication",
  "practice-growth": "Practice growth",
  "pediatrics-prenatal": "Pediatrics",
  neurology: "Neurology",
  philosophy: "Philosophy",
  students: "Students",
  business: "Business",
};

type Search = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function hrefFor(current: Record<string, string>, patch: Record<string, string | null>): string {
  const next = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (!value) delete next[key];
    else next[key] = value;
  }
  const params = new URLSearchParams(next);
  const query = params.toString();
  return query ? `/seminars?${query}` : "/seminars";
}

function chipClass(active: boolean): string {
  return active
    ? "inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-3 py-2 text-sm font-bold text-white"
    : "inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-bold text-neuro-navy hover:bg-neuro-cream";
}

export default async function SeminarsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams;
  const current = {
    topic: one(raw.topic),
    when: one(raw.when),
    country: one(raw.country),
    format: one(raw.format),
    ce: one(raw.ce),
    price: one(raw.price),
    q: one(raw.q),
    past: one(raw.past),
    view: one(raw.view),
  };
  const past = current.past === "1" || current.when === "past";
  const seminars = await listSeminars({
    topic: current.topic || undefined,
    when: current.when || undefined,
    country: current.country || undefined,
    format: current.format || undefined,
    ce: current.ce === "1",
    price: current.price || undefined,
    q: current.q || undefined,
    past,
  });
  const filtersActive = Boolean(current.topic || current.country || current.format || current.ce === "1" || current.price || current.q || current.when === "next-3-months");
  // Upcoming first, then a "Past events" section. Before this, an empty upcoming
  // list showed "No seminars match those filters" even with no filters set.
  const allPastEvents = past || filtersActive ? [] : await listSeminars({ past: true });
  const pastEvents = allPastEvents.slice(0, 9);
  const sample = exampleListing();
  // First visit with nothing upcoming: lead with a sample listing instead of an empty box.
  const emptyDefault = !past && !filtersActive && seminars.length === 0;
  const featured = past ? [] : seminars.filter((seminar) => seminar.featured);
  const showRail = featured.length > 0 && featured.length < seminars.length;
  const listSeminarsRows = showRail ? seminars.filter((seminar) => !seminar.featured) : seminars;
  const pins = seminars.flatMap((seminar) => {
    const pin = seminarMapPin(seminar);
    return pin ? [pin] : [];
  });
  const unmapped = seminars.length - pins.length;
  const nextEvent = seminars.find((seminar) => seminar.startDate) || seminars[0];
  const groups = new Map<string, typeof listSeminarsRows>();
  for (const seminar of listSeminarsRows) {
    const key = monthKey(seminar.startDate, seminar.dates);
    groups.set(key, [...(groups.get(key) || []), seminar]);
  }
  const preserved = Object.fromEntries(Object.entries(current).filter(([, value]) => value && value !== "0"));
  const upcomingActive = !past && current.when !== "next-3-months";
  const filterLinks = (
    <div className="flex flex-col gap-2">
      <Link aria-pressed={upcomingActive} className={chipClass(upcomingActive)} href={hrefFor(preserved, { past: null, when: null })}>Upcoming</Link>
      <Link aria-pressed={past} className={chipClass(past)} href={hrefFor(preserved, { past: past ? null : "1", when: null, view: null })}>Past seminars</Link>
      <Link aria-pressed={current.when === "next-3-months"} className={chipClass(current.when === "next-3-months")} href={hrefFor(preserved, { when: current.when === "next-3-months" ? null : "next-3-months", past: null })}>Next 3 months</Link>
      <Link aria-pressed={current.ce === "1"} className={chipClass(current.ce === "1")} href={hrefFor(preserved, { ce: current.ce === "1" ? null : "1" })}>CE hours</Link>
      <Link aria-pressed={current.price === "under-500"} className={chipClass(current.price === "under-500")} href={hrefFor(preserved, { price: current.price === "under-500" ? null : "under-500" })}>Under $500</Link>
      <Link aria-pressed={current.price === "500-plus"} className={chipClass(current.price === "500-plus")} href={hrefFor(preserved, { price: current.price === "500-plus" ? null : "500-plus" })}>$500 and up</Link>
      {["US", "AU", "GB", "CA"].map((code) => (
        <Link key={code} aria-pressed={current.country === code} className={chipClass(current.country === code)} href={hrefFor(preserved, { country: current.country === code ? null : code })}>{code}</Link>
      ))}
      {SEMINAR_CONFIG.topics.map((topic) => (
        <Link key={topic} aria-pressed={current.topic === topic} className={chipClass(current.topic === topic)} href={hrefFor(preserved, { topic: current.topic === topic ? null : topic })}>{TOPIC_LABELS[topic]}</Link>
      ))}
      <Link className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-bold text-neuro-orange-ink" href="/seminars">Clear filters</Link>
    </div>
  );
  const mapView = current.view === "map";
  const emptyState = filtersActive ? (
    <div className="rounded-3xl bg-white p-8 text-center">
      <h2 className="text-xl font-black text-neuro-navy">No seminars match those filters</h2>
      <div className="mt-4 flex justify-center gap-3">
        <Link href="/seminars" className="inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white">Clear filters</Link>
        <a href="#notify" className="inline-flex min-h-11 items-center rounded-xl border border-black/10 px-4 text-sm font-bold">Get notified</a>
      </div>
    </div>
  ) : past ? (
    <div className="rounded-3xl bg-white p-8 text-center">
      <h2 className="text-xl font-black text-neuro-navy">No past seminars yet</h2>
    </div>
  ) : (
    <div data-empty-upcoming className="flex flex-col gap-3 rounded-2xl border border-black/5 bg-white/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-gray-600"><span className="font-bold text-neuro-navy">No upcoming seminars are listed right now.</span> New dates are added as hosts are approved.</p>
      <a href="#notify" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white">Get notified</a>
    </div>
  );
  const list = listSeminarsRows.length === 0 ? emptyState : (
    <div data-seminar-list className="space-y-8">
      {[...groups.entries()].map(([key, rows]) => (
        <section key={key} data-month={key}>
          <h2 className="mb-4 text-lg font-black text-neuro-navy">{monthLabel(key)}</h2>
          <div className="grid gap-4 lg:grid-cols-1">
            {rows.map((seminar) => (
              <MapHover key={seminar.id} slug={seminar.slug}>
                <SeminarCard seminar={seminar} past={past} />
              </MapHover>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
  const plainList = seminars.length === 0 ? list : (
    <div data-seminar-list className="space-y-8">
      {[...groups.entries()].map(([key, rows]) => (
        <section key={key} data-month={key}>
          <h2 className="mb-4 text-lg font-black text-neuro-navy">{monthLabel(key)}</h2>
          <div className="grid gap-4 lg:grid-cols-3">
            {rows.map((seminar) => <SeminarCard key={seminar.id} seminar={seminar} past={past} />)}
          </div>
        </section>
      ))}
    </div>
  );

  return (
    <main data-nc-seminars="ready" className="min-h-dvh bg-neuro-cream pb-28">
      <section data-seminars-hero className="nc-seminars-hero relative overflow-hidden bg-neuro-navy px-5 pb-10 pt-28 text-white md:pb-14">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-neuro-orange-ink/20 blur-3xl" aria-hidden />
        <div className="nc-seminars-hero-grid relative mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">NeuroChiro Seminars</p>
            <h1 className="mt-3 text-4xl font-black leading-[1.05] tracking-tight text-white md:text-6xl">The seminar calendar for nervous system chiropractors</h1>
            <p className="mt-4 max-w-xl text-base text-white/75 md:text-lg">A reviewed calendar of chiropractic seminars for nervous system focused chiropractors and students. Every event is checked by our team before it is listed, with dates, location, CE hours, and price up front.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {nextEvent?.startDate && !past ? <Countdown start={nextEvent.startDate} /> : null}
              <a href="#results" className="inline-flex min-h-12 items-center rounded-2xl bg-white px-6 text-base font-black text-neuro-navy">Browse seminars</a>
              <Link href="/seminars/host" className="inline-flex min-h-12 items-center rounded-2xl bg-neuro-orange-ink px-6 text-base font-black text-white">Host a seminar</Link>
            </div>
            <p className="mt-4 text-sm text-white/60">
              <Link href={EXAMPLE_LISTING_PATH} className="font-bold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">See an example listing</Link>
              {!past && !filtersActive && seminars.length > 0 ? ` · ${seminars.length} upcoming` : ""}
              {allPastEvents.length > 0 ? ` · ${allPastEvents.length} past ${allPastEvents.length === 1 ? "event" : "events"} listed` : ""}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/10">
              <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">For attendees</p>
              <p className="mt-2 text-lg font-black text-white">Find training worth the travel</p>
              <ul className="mt-3 space-y-2 text-sm text-white/80">
                {["Reviewed listings, not a link dump", "CE hours, dates, and price on every card", "Speakers, schedule, and a map before you register"].map((item) => (
                  <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-neuro-orange" aria-hidden />{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/10">
              <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">For hosts</p>
              <p className="mt-2 text-lg font-black text-white">Reach the doctors you teach</p>
              <ul className="mt-3 space-y-2 text-sm text-white/80">
                {["A tracked registration link on every listing", "A promotion calendar with real dates", "A post-event report with views and registrations"].map((item) => (
                  <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-neuro-orange" aria-hidden />{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {emptyDefault ? (
        <section data-example-section className="mx-auto max-w-6xl px-5 pt-8">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-2xl font-black text-neuro-navy">What a listing looks like</h2>
            <p className="text-sm text-gray-600">A sample, so you know what to expect.</p>
          </div>
          <article data-example-card className="grid overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 md:grid-cols-[1.05fr_1fr]">
            <Link href={EXAMPLE_LISTING_PATH} className="relative block aspect-video bg-neuro-navy md:aspect-auto md:min-h-72" aria-label="See an example listing">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sample.heroImageUrl || ""} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute left-4 top-4 rounded-full bg-amber-300 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-neuro-navy">Example listing</span>
              <span className="absolute right-4 top-4 inline-flex items-center rounded-full bg-neuro-orange-ink px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">Featured</span>
            </Link>
            <div className="flex flex-col justify-center p-6 md:p-8">
              <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Featured placement</p>
              <h3 className="mt-2 text-2xl font-black leading-tight text-neuro-navy md:text-3xl">{sample.title}</h3>
              <p className="mt-1 text-gray-600">{sample.tagline}</p>
              <ul className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-neuro-navy">
                {["Schedule", "Speakers", `${sample.ceHours} CE hours`, "Map", "Register link"].map((item) => (
                  <li key={item} className="rounded-full bg-neuro-cream px-3 py-1.5">{item}</li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-gray-600">Hosts get a page like this for every seminar: hero, schedule, speakers, CE credit, location map, and a tracked Register button. This one is a sample and cannot be registered for.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={EXAMPLE_LISTING_PATH} className="inline-flex min-h-12 items-center rounded-2xl bg-neuro-navy px-6 text-base font-black text-white">See an example listing</Link>
                <Link href="/seminars/host" className="inline-flex min-h-12 items-center rounded-2xl border border-black/10 px-6 text-base font-black text-neuro-navy">Host a seminar</Link>
              </div>
            </div>
          </article>
        </section>
      ) : null}

      {showRail && (
        <section className="mx-auto max-w-6xl px-5 pt-6" data-featured-rail>
          <h2 className="mb-3 text-sm font-black uppercase tracking-widest text-neuro-orange-ink">Featured</h2>
          <div className="flex snap-x gap-4 overflow-x-auto pb-2">
            {featured.map((seminar) => (
              <div key={seminar.id} className="w-[78%] shrink-0 snap-start sm:w-80">
                <SeminarCard seminar={seminar} />
              </div>
            ))}
          </div>
        </section>
      )}

      {emptyDefault ? null : <div className="nc-bleed-bar nc-seminars-sticky sticky top-16 z-30 border-b border-black/5 bg-neuro-cream/95 py-3 backdrop-blur">
        <div className="nc-safe-inline nc-pad-5 mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto">
          <FilterSheet>{filterLinks}</FilterSheet>
          <form action="/seminars" className="min-w-48 flex-1">
            {Object.entries(preserved).filter(([key]) => key !== "q").map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
            <input name="q" defaultValue={current.q} placeholder="Search seminars" className="min-h-11 w-full rounded-full border border-black/10 bg-white px-4 text-base" />
          </form>
          <Link href={hrefFor(preserved, { view: mapView ? null : "map" })} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-black/10 bg-white px-4 text-sm font-bold">
            {mapView ? "List" : "Map"}
          </Link>
        </div>
      </div>}

      <div id="results" className={`mx-auto grid max-w-6xl gap-8 px-5 py-8 ${emptyDefault ? "" : "lg:grid-cols-[240px_1fr]"}`}>
        {emptyDefault ? null : <aside className="hidden lg:block">{filterLinks}</aside>}
        <div>
          {mapView ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="hidden lg:block">{seminars.length === 0 ? plainList : list}</div>
              <div>
                <p className="mb-2 text-sm font-bold text-neuro-navy">{pins.length} {pins.length === 1 ? "seminar" : "seminars"} on map</p>
                {unmapped > 0 ? <p className="mb-2 text-sm text-gray-600">{unmapped} {unmapped === 1 ? "event" : "events"} without a mapped location</p> : null}
                <div className="nc-seminar-map h-[70vh] overflow-hidden rounded-3xl border border-black/5 bg-white">
                  <SeminarMap pins={pins} />
                </div>
              </div>
            </div>
          ) : seminars.length === 0 ? plainList : (
            <div data-seminar-list className="space-y-8">
              {[...groups.entries()].map(([key, rows]) => (
                <section key={key} data-month={key}>
                  <h2 className="mb-4 text-lg font-black text-neuro-navy">{monthLabel(key)}</h2>
                  <div className="grid gap-4 lg:grid-cols-3">
                    {rows.map((seminar) => <SeminarCard key={seminar.id} seminar={seminar} past={past} />)}
                  </div>
                </section>
              ))}
            </div>
          )}
          {pastEvents.length > 0 && !mapView ? (
            <section data-past-events className="mt-12">
              <div className="mb-4 flex items-end justify-between gap-3">
                <h2 className="text-2xl font-black text-neuro-navy">Past events</h2>
                <Link href="/seminars?past=1" className="inline-flex min-h-11 items-center text-sm font-bold text-neuro-orange-ink">See all past events</Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pastEvents.map((seminar) => <SeminarCard key={seminar.id} seminar={seminar} past />)}
              </div>
            </section>
          ) : !past ? (
            <p className="mt-8">
              <Link href="/seminars?past=1" className="inline-flex min-h-11 items-center text-sm font-bold text-neuro-orange-ink">Past seminars</Link>
            </p>
          ) : null}
        </div>
      </div>

      <section id="notify" className="mx-auto max-w-3xl px-5 pb-8">
        <LeadCaptureInline source="seminar_newsletter" headline="New seminars, once a month" description="Dates, cities, and CE hours. No filler." buttonText="Email me" variant="card" />
      </section>

      <section data-host-strip className="mx-auto mb-10 max-w-6xl px-5">
        <div className="rounded-3xl bg-neuro-navy px-6 py-8 text-white md:px-10 md:py-10">
          <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">How it works for hosts</p>
          <h2 className="mt-2 text-2xl font-black text-white md:text-3xl">Three steps from your seminar to a live listing</h2>
          <ol className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              { title: "Pick a package", body: `Listed is ${formatMoney(SEMINAR_CONFIG.tiers.listed.priceUsd, "USD")}. Boost and Full Launch add featured placement and promotion.` },
              { title: "We review it", body: "Send your details. Every seminar is reviewed and set up before it goes live." },
              { title: "Share it and see the results", body: "You get a tracked registration link, a promotion calendar, and a post-event report." },
            ].map((step, index) => (
              <li key={step.title} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/10">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neuro-orange-ink text-sm font-black text-white">{index + 1}</span>
                <p className="mt-3 font-black text-white">{step.title}</p>
                <p className="mt-1 text-sm text-white/75">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/seminars/host" className="inline-flex min-h-12 items-center rounded-2xl bg-neuro-orange-ink px-6 text-base font-black text-white">See host packages</Link>
            <Link href={EXAMPLE_LISTING_PATH} className="inline-flex min-h-12 items-center rounded-2xl border border-white/20 px-6 text-base font-black text-white">See an example listing</Link>
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd(past ? [] : seminars)) }} />
    </main>
  );
}
