import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getPortalContext } from "@/lib/portal/context";
import { getSeminarForHost } from "@/lib/seminars/queries";
import { networkReach, seminarPerformance } from "@/lib/seminars/network";
import { promotionItems, promotionTimeline, seminarTierFromListing } from "@/lib/seminars/promotion";
import { formatDateRange, formatSeminarLocation } from "@/lib/seminars/format";
import { SEMINAR_HOST_TIERS } from "@/config/seminars";
import { HostPromotionPanel } from "@/components/seminars/HostPromotionPanel";

export const dynamic = "force-dynamic";

export default async function HostPromotionPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getPortalContext();
  if (!ctx) redirect("/login");
  const { id } = await params;
  const seminar = await getSeminarForHost(id, ctx.userId);
  if (!seminar) notFound();
  const tierId = seminarTierFromListing(seminar.raw.listing_tier) || "listed";
  const [performance, reach] = await Promise.all([
    seminarPerformance(seminar.id, seminar.pageViews),
    networkReach(seminar.state).catch(() => null),
  ]);
  const published = seminar.approved && ["published", "completed", "approved"].includes(seminar.status);
  const items = promotionItems({
    tierId,
    published,
    upcoming: seminar.upcoming,
    hasRegistrationLink: Boolean(seminar.registrationLink),
    featuredUntil: seminar.featuredUntil,
    featuredDays: SEMINAR_HOST_TIERS[tierId].featuredDays || 30,
  });
  const createdAt = typeof seminar.raw.created_at === "string" ? seminar.raw.created_at : null;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link href="/doctor/seminars" className="inline-flex min-h-11 items-center text-sm font-bold text-portal-ink">Back to your seminars</Link>
      <HostPromotionPanel
        title={seminar.title}
        dates={formatDateRange(seminar.startDate, seminar.endDate, seminar.timeZone, seminar.dates)}
        place={formatSeminarLocation(seminar) || "Location to be announced"}
        tierId={tierId}
        items={items}
        timeline={promotionTimeline(tierId, seminar.startDate, undefined, published ? createdAt : null)}
        performance={performance}
        reach={reach}
        eventUrl={`https://www.neurochiro.co/seminars/${seminar.slug}`}
        trackedUrl={`https://www.neurochiro.co/go/seminar/${seminar.slug}`}
        example={false}
        upcoming={seminar.upcoming}
        publicPageHref={`/seminars/${seminar.slug}`}
      />
    </div>
  );
}
