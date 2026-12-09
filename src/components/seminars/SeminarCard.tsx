import Link from "next/link";
import type { SeminarRecord } from "@/lib/seminars/types";
import { formatDateRange, formatSeminarLocation, priceLabel, seatsLeftLabel } from "@/lib/seminars/format";
import { resolveSeminarHost } from "@/lib/seminars/host";
import { SeminarImage } from "./SeminarImage";
import { seminarTierFromListing, tierBadge } from "@/lib/seminars/promotion";
import { TierBadge } from "./TierBadge";

export function SeminarCard({ seminar, past = false, href, example = false }: { seminar: SeminarRecord; past?: boolean; href?: string; example?: boolean }) {
  const when = formatDateRange(seminar.startDate, seminar.endDate, seminar.timeZone, seminar.dates);
  const host = resolveSeminarHost(seminar).name;
  const place = formatSeminarLocation(seminar);
  const seats = seatsLeftLabel(seminar.capacity, seminar.seatsSold);
  const day = seminar.startDate ? seminar.startDate.slice(8, 10).replace(/^0/, "") : "";
  const month = seminar.startDate
    ? new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(new Date(`${seminar.startDate}T12:00:00Z`))
    : "";

  const badge = past ? null : tierBadge(seminarTierFromListing(seminar.raw?.listing_tier), { upcoming: seminar.upcoming });

  return (
    <article data-seminar-card data-featured={seminar.featured ? "1" : "0"} className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
      <Link href={href || `/seminars/${seminar.slug}`} className="block min-h-11">
        <div className="relative aspect-video bg-neuro-navy">
          <SeminarImage src={seminar.heroImageUrl} alt="" />
          {month && (
            <div className="absolute left-3 top-3 rounded-xl bg-white px-3 py-2 text-center shadow">
              <p className="text-[10px] font-black uppercase tracking-widest text-neuro-orange-ink">{month}</p>
              <p className="text-lg font-black leading-none text-neuro-navy">{day}</p>
            </div>
          )}
          {badge ? <div className="absolute right-3 top-3"><TierBadge label={badge.label} tier={badge.tier} /></div> : null}
          {example ? <span data-example-badge className="absolute bottom-3 left-3 rounded-full bg-amber-300 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-neuro-navy">Example listing</span> : null}
        </div>
        <div className="space-y-2 p-4">
          <h3 className="line-clamp-2 text-base font-black text-neuro-navy">{seminar.title}</h3>
          <p className="text-sm text-gray-500">{when}</p>
          <p className="text-sm text-gray-600">{place || "Location to be announced"}</p>
          {host && <p className="text-sm font-semibold text-neuro-navy">{host}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {seminar.ceHours ? <span className="rounded-full bg-neuro-cream px-2 py-1 text-xs font-bold text-neuro-navy">{seminar.ceHours} CE</span> : null}
            <span className="text-sm font-black text-neuro-orange-ink">{priceLabel({ price: seminar.price, priceFrom: seminar.priceFrom, currency: seminar.currency, country: seminar.countryCode })}</span>
            {seats ? <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">{seats}</span> : null}
            {!past && !example && seminar.registrationLink ? <span className="text-xs font-bold uppercase tracking-wide text-neuro-navy">Register</span> : null}
          </div>
        </div>
      </Link>
    </article>
  );
}
