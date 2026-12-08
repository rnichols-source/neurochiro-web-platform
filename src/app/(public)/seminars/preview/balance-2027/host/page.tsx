import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HostPromotionPanel } from "@/components/seminars/HostPromotionPanel";
import { balance2027, balance2027Content, balance2027PromotionExample, balance2027ReportExample } from "@/lib/seminars/fixtures/balance-2027";
import { networkReach } from "@/lib/seminars/network";
import { previewPagesEnabled } from "@/lib/seminars/preview";
import { promotionItems, promotionTimeline } from "@/lib/seminars/promotion";
import { appendUtm } from "@/lib/seminars/utm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "BALANCE 2027 host view preview | NeuroChiro",
  robots: { index: false, follow: false },
};

export default async function BalanceHostPreviewPage() {
  if (!previewPagesEnabled()) notFound();
  const reach = await networkReach("FL").catch(() => null);
  const items = promotionItems({
    tierId: "full_launch",
    published: true,
    upcoming: true,
    hasRegistrationLink: true,
    featuredUntil: balance2027.featuredUntil,
    overrides: balance2027PromotionExample,
  });
  return (
    <main data-nc-seminars="ready" className="min-h-dvh bg-neuro-cream px-5 pb-20 pt-28">
      <div data-preview-banner className="fixed inset-x-0 top-0 z-[60] bg-amber-300 px-4 py-2 text-center text-xs font-black text-neuro-navy">
        Preview of the host view. Tier, statuses, and results are example data. Directory counts are live.
      </div>
      <div className="mx-auto max-w-4xl">
        <p className="mb-4 text-sm font-bold text-gray-600"><Link href="/seminars/preview/balance-2027" className="text-neuro-orange-ink">Back to the event page</Link></p>
        <HostPromotionPanel
          title={balance2027.title}
          dates="Feb 5 to 6, 2027"
          place="DoubleTree by Hilton, Jacksonville, FL"
          tierId="full_launch"
          items={items}
          timeline={promotionTimeline("full_launch", balance2027.startDate, Date.parse("2026-12-08T17:00:00Z"), "2026-12-08")}
          performance={balance2027ReportExample}
          reach={reach}
          eventUrl={`https://www.neurochiro.co/seminars/${balance2027.slug}`}
          trackedUrl={`https://www.neurochiro.co/go/seminar/${balance2027.slug}`}
          example
          upcoming
          publicPageHref="/seminars/preview/balance-2027"
        />
        <p className="mt-6 text-xs text-gray-500">Registration goes to {balance2027Content.registerUrl} with NeuroChiro tracking tags ({appendUtm(balance2027Content.registerUrl, balance2027.slug).split("?")[1]}).</p>
      </div>
    </main>
  );
}
