import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getHostSummary, getRelated, getSeminarBySlug } from "@/lib/seminars/queries";
import { seminarPerformance } from "@/lib/seminars/network";
import { seminarTierFromListing } from "@/lib/seminars/promotion";
import { EventPage, type EventSpeaker } from "@/components/seminars/EventPage";
import { isUuid, slugify } from "@/lib/seminars/slug";
import { formatDateRange, formatSeminarLocation, seminarMetaTitle, withoutDashes } from "@/lib/seminars/format";
import { extractSponsors } from "@/lib/seminars/agenda";
import { resolveSeminarHost } from "@/lib/seminars/host";
import { breadcrumbJsonLd, seminarJsonLd } from "@/lib/seminars/jsonld";
import { SEMINAR_CONFIG } from "@/config/seminars";
import { memberTicketPrice } from "@/lib/seminars/utm";
import SeminarReviews from "./seminar-reviews";
import { ViewBeacon } from "./view-beacon";
import { RsvpForm } from "./rsvp-form";

type Params = { slug: string };

function rows(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item && typeof item === "object") as Record<string, unknown>[];
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String).filter(Boolean) : [];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const seminar = await getSeminarBySlug(slug);
  if (!seminar) return { title: "Seminar | NeuroChiro" };
  const when = formatDateRange(seminar.startDate, seminar.endDate, seminar.timeZone, seminar.dates);
  const place = formatSeminarLocation(seminar);
  const title = seminarMetaTitle(seminar.title, place, when);
  const description = (seminar.tagline || seminar.description || `${seminar.title} on NeuroChiro.`).replace(/\s+/g, " ").slice(0, 155);
  const image = `https://www.neurochiro.co/api/og/seminar/${seminar.slug}`;
  return {
    title,
    description,
    alternates: { canonical: `https://www.neurochiro.co/seminars/${seminar.slug}` },
    openGraph: { title, description, url: `https://www.neurochiro.co/seminars/${seminar.slug}`, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SeminarLanding({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const query = await searchParams;
  const seminar = await getSeminarBySlug(slug);
  if (!seminar) notFound();
  if (isUuid(slug)) permanentRedirect(`/seminars/${seminar.slug}`);

  const [related, performance] = await Promise.all([
    getRelated(seminar),
    seminarPerformance(seminar.id, seminar.pageViews).catch(() => null),
  ]);
  const host = resolveSeminarHost(seminar);
  const hostSummary = host.verified ? await getHostSummary(seminar.hostId).catch(() => null) : null;
  const registerHref = seminar.registrationLink ? `/go/seminar/${seminar.slug}` : "#tickets";
  const sponsors = extractSponsors(seminar.schedule, seminar.sponsors);
  const speakers: EventSpeaker[] = rows(seminar.speakers).map((speaker) => {
    const name = String(speaker.name || "Speaker");
    return {
      name,
      title: speaker.title ? withoutDashes(String(speaker.title)) : null,
      photoUrl: speaker.photo_url ? String(speaker.photo_url) : speaker.image_url ? String(speaker.image_url) : null,
      bio: speaker.bio ? withoutDashes(String(speaker.bio)).slice(0, 280) : null,
      href: `/seminars/${seminar.slug}/speakers/${slugify(name)}`,
    };
  });
  const faqs = rows(seminar.faq);
  const audiences = [...new Set(strings(seminar.audiences).concat(strings(seminar.raw.target_audience)))];
  const member = memberTicketPrice({
    price: Number(seminar.priceFrom || seminar.price || 0),
    isMember: true,
    discountPct: SEMINAR_CONFIG.defaultMemberDiscountPct,
  });
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  const shareUrl = `https://www.neurochiro.co/seminars/${seminar.slug}`;
  const interest = performance ? performance.registerClicks + performance.rsvps : null;

  return (
    <>
      <EventPage
        seminar={seminar}
        tierId={seminarTierFromListing(seminar.raw.listing_tier)}
        registerHref={registerHref}
        hostName={host.name}
        hostHref={host.verified && host.profileSlug ? `/directory/${host.profileSlug}` : null}
        hostMeta={host.verified ? seminar.hostDoctor?.clinic_name || null : null}
        hostBio={seminar.instructorBio || (hostSummary?.bio ? withoutDashes(String(hostSummary.bio)).slice(0, 420) : null)}
        speakers={speakers}
        outcomes={seminar.outcomes || []}
        audiences={audiences}
        related={related}
        shareUrl={shareUrl}
        calendarIcsHref={seminar.startDate ? `/seminars/${seminar.slug}/calendar.ics` : null}
        interestCount={interest}
        canceled={Boolean(query.canceled)}
        memberNote={seminar.upcoming && Number(seminar.priceFrom || 0) > 0 ? (
          <p>NeuroChiro members save about {formatMemberSave(seminar.priceFrom, member.amount, seminar.currency)}. <Link href={`/pricing/doctors?return=/seminars/${seminar.slug}`} className="font-bold text-neuro-orange-ink">Join NeuroChiro</Link></p>
        ) : null}
        ticketsExtra={seminar.upcoming ? (
          <div>
            <h3 className="font-black text-neuro-navy">I&apos;m going, remind me</h3>
            <div className="mt-3"><RsvpForm slug={seminar.slug} email={user?.email} /></div>
          </div>
        ) : null}
        afterContent={
          <>
            {seminar.whatsIncluded?.length ? (
              <section>
                <h2 className="text-2xl font-black text-neuro-navy">What&apos;s included</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-gray-700">{seminar.whatsIncluded.map((item) => <li key={item}>{item}</li>)}</ul>
              </section>
            ) : null}
            {sponsors.length > 0 ? (
              <section>
                <h2 className="text-2xl font-black text-neuro-navy">Sponsors</h2>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {sponsors.map((sponsor) => (
                    <li key={sponsor.name} className="rounded-2xl bg-white p-4">
                      <p className="font-black text-neuro-navy">{sponsor.name}</p>
                      <p className="text-sm text-gray-600">{sponsor.context}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {faqs.length > 0 || seminar.refundPolicy || seminar.transferPolicy ? (
              <section>
                <h2 className="text-2xl font-black text-neuro-navy">Questions</h2>
                <div className="mt-3 space-y-3">
                  {faqs.map((item, index) => (
                    <details key={index} className="rounded-2xl bg-white p-4">
                      <summary className="cursor-pointer font-bold text-neuro-navy">{withoutDashes(String(item.question || item.q || "Question"))}</summary>
                      <p className="mt-2 text-sm text-gray-700">{withoutDashes(String(item.answer || item.a || ""))}</p>
                    </details>
                  ))}
                </div>
                {seminar.refundPolicy ? <p className="mt-4 text-sm text-gray-700"><strong>Refunds. </strong>{seminar.refundPolicy}</p> : null}
                {seminar.transferPolicy ? <p className="mt-2 text-sm text-gray-700"><strong>Transfers. </strong>{seminar.transferPolicy}</p> : null}
              </section>
            ) : null}
            <section id="reviews">
              <h2 className="mb-3 text-2xl font-black text-neuro-navy">Reviews</h2>
              <SeminarReviews seminarId={seminar.id} />
            </section>
          </>
        }
      />
      <ViewBeacon slug={seminar.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(seminarJsonLd(seminar)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(seminar)) }} />
    </>
  );
}

function formatMemberSave(from: number | null, memberAmount: number, currency: string): string {
  const base = Number(from || 0);
  const saved = Math.max(0, Math.round((base - memberAmount) * 100) / 100);
  if (saved <= 0) return "on the member price";
  return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: Number.isInteger(saved) ? 0 : 2 }).format(saved);
}
