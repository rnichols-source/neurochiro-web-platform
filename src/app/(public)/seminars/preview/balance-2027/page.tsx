import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventPage } from "@/components/seminars/EventPage";
import { balance2027, balance2027Content, BALANCE_2027_SOURCES } from "@/lib/seminars/fixtures/balance-2027";
import { previewPagesEnabled } from "@/lib/seminars/preview";
import { appendUtm } from "@/lib/seminars/utm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "BALANCE 2027 preview | NeuroChiro",
  robots: { index: false, follow: false },
};

export default function BalancePreviewPage() {
  if (!previewPagesEnabled()) notFound();
  const tracked = appendUtm(balance2027Content.registerUrl, balance2027.slug);
  return (
    <EventPage
      seminar={balance2027}
      tierId="full_launch"
      registerHref={tracked}
      hostName={balance2027Content.hostName}
      hostMeta={balance2027Content.hostMeta}
      hostBio={balance2027Content.hostBio}
      speakers={balance2027Content.speakers}
      outcomes={balance2027Content.outcomes}
      highlights={balance2027Content.highlights}
      audiences={balance2027Content.audiences}
      agendaNote={balance2027Content.agendaNote}
      heroFit="contain"
      shareUrl="https://www.neurochiro.co/seminars"
      banner={
        <div data-preview-banner className="fixed inset-x-0 top-0 z-[60] bg-amber-300 px-4 py-2 text-center text-xs font-black text-neuro-navy">
          Preview only. Not live on neurochiro.co. Event details from NeuroInfiniti&apos;s public pages. <Link href="/seminars/preview/balance-2027/host" className="underline">See the host view</Link>
        </div>
      }
      afterContent={
        <section className="rounded-3xl border border-dashed border-black/15 p-5 text-xs text-gray-500">
          <p className="font-bold text-gray-600">Sources for this preview</p>
          <ul className="mt-1 space-y-1">{BALANCE_2027_SOURCES.map((url) => <li key={url} className="break-all">{url}</li>)}</ul>
        </section>
      }
    />
  );
}
