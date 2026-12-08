import type { Metadata } from "next";
import Link from "next/link";
import { EventPage } from "@/components/seminars/EventPage";
import { SeminarCard } from "@/components/seminars/SeminarCard";
import { EXAMPLE_LISTING_PATH, exampleContent, exampleListing } from "@/lib/seminars/fixtures/example-listing";
import { promotionTimeline } from "@/lib/seminars/promotion";
import { SEMINAR_HOST_TIERS } from "@/config/seminars";
import { formatMoney } from "@/lib/seminars/format";

// Dates in the sample move forward on their own, so rebuild it hourly.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Example seminar listing | NeuroChiro Seminars",
  description: "See what a seminar listing looks like on NeuroChiro: hero, schedule, speakers, CE credit, location map, and featured placement. This is a sample.",
  alternates: { canonical: "https://www.neurochiro.co/seminars/example" },
  robots: { index: false, follow: true },
};

const CHANNEL_STYLE: Record<string, string> = {
  Website: "bg-neuro-navy text-white",
  Instagram: "bg-neuro-orange-ink text-white",
  Email: "bg-amber-200 text-neuro-navy",
  Report: "bg-neuro-cream text-neuro-navy ring-1 ring-black/10",
};

function shortDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

export default function ExampleListingPage() {
  const now = Date.now();
  const seminar = exampleListing(now);
  const today = new Date(now).toISOString().slice(0, 10);
  const timeline = promotionTimeline("full_launch", seminar.startDate, now, today);
  const tier = SEMINAR_HOST_TIERS.full_launch;

  return (
    <EventPage
      example
      seminar={seminar}
      tierId="full_launch"
      registerHref="/seminars/host"
      hostName={exampleContent.hostName}
      hostMeta={exampleContent.hostMeta}
      hostBio={exampleContent.hostBio}
      speakers={exampleContent.speakers}
      outcomes={exampleContent.outcomes}
      highlights={exampleContent.highlights}
      audiences={exampleContent.audiences}
      shareUrl={`https://www.neurochiro.co${EXAMPLE_LISTING_PATH}`}
      banner={
        <div data-example-banner className="mb-5 rounded-2xl bg-amber-300 px-4 py-3 text-sm font-bold text-neuro-navy">
          This is an example listing. It is not a real event and nothing here can be bought or registered for.{" "}
          <Link href="/seminars/host" className="underline">See host packages</Link>
        </div>
      }
      afterContent={
        <>
          <section id="placement" className="scroll-mt-32">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Boosted and Full Launch listings</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-neuro-navy">Where this listing shows up</h2>
            <p className="mt-2 max-w-2xl text-gray-700">Featured listings sit at the top of the Seminars page with a Featured badge, then go out in the weekly Instagram story roundup. This is how the card looks to a visitor browsing the board.</p>
            <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,360px)_1fr] md:items-start">
              <div data-example-featured-card>
                <SeminarCard seminar={seminar} href={EXAMPLE_LISTING_PATH} example />
              </div>
              <div className="relative mx-auto aspect-[9/16] w-full max-w-[220px] overflow-hidden rounded-3xl bg-neuro-navy p-4 text-white shadow-xl ring-1 ring-black/10 md:mx-0" aria-label="Example Instagram story">
                <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-neuro-orange-ink/40 blur-2xl" aria-hidden />
                <p className="relative text-[10px] font-black uppercase tracking-widest text-neuro-orange">Seminars coming up</p>
                <p className="relative mt-3 text-lg font-black leading-tight text-white">{seminar.title}</p>
                <p className="relative mt-1 text-xs font-semibold text-white/75">Nashville, TN</p>
                <p className="relative mt-4 inline-flex rounded-full bg-white/15 px-2 py-1 text-[10px] font-black uppercase tracking-widest text-white">Example story</p>
                <p className="absolute inset-x-4 bottom-4 rounded-xl bg-white px-3 py-2 text-center text-[11px] font-black text-neuro-navy">neurochiro.co/seminars</p>
              </div>
            </div>
          </section>

          <section id="promotion" className="scroll-mt-32">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Included with {tier.name}, {formatMoney(tier.priceUsd, "USD")}</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-neuro-navy">The promotion calendar</h2>
            <p className="mt-2 max-w-2xl text-gray-700">Hosts see the planned date for every story, post, email, Reel, and Live, counted back from their start date. These dates are for the sample event. The team confirms exact dates with each host.</p>
            <ol className="mt-5 grid gap-3 sm:grid-cols-2">
              {timeline.map((entry) => (
                <li key={`${entry.key}-${entry.date}`} className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5">
                  <span className="mt-0.5 w-14 shrink-0 text-sm font-black text-neuro-navy">{shortDate(entry.date)}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-neuro-navy">{entry.label}</span>
                    <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-widest ${CHANNEL_STYLE[entry.channel] || ""}`}>{entry.channel}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section id="report" className="scroll-mt-32">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">After the event</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-neuro-navy">A report with real numbers</h2>
            <p className="mt-2 max-w-2xl text-gray-700">Every listing comes with a tracked registration link. After the event the host gets a report with page views, Register clicks, and reminders saved. The numbers are real or they are not shown.</p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-3">
              {["Page views", "Register clicks", "Reminders saved"].map((label) => (
                <div key={label} className="rounded-2xl bg-white p-4 ring-1 ring-black/5">
                  <dt className="text-xs font-bold uppercase tracking-widest text-gray-500">{label}</dt>
                  <dd className="mt-1 text-sm font-bold text-neuro-navy">Counted for your event</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-3xl bg-neuro-navy p-6 text-white md:p-8">
            <h2 className="text-2xl font-black text-white">Want a page like this for your seminar?</h2>
            <p className="mt-2 max-w-2xl text-white/75">Pick a package, send us your details, and we review and set it up. Listed starts at {formatMoney(SEMINAR_HOST_TIERS.listed.priceUsd, "USD")}.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/seminars/host" className="inline-flex min-h-12 items-center rounded-2xl bg-neuro-orange-ink px-6 text-base font-black text-white">See host packages</Link>
              <Link href="/seminars" className="inline-flex min-h-12 items-center rounded-2xl border border-white/20 px-6 text-base font-black text-white">Back to Seminars</Link>
            </div>
          </section>
        </>
      }
    />
  );
}
