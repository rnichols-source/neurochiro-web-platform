import Link from "next/link";
import { BarChart3, CalendarClock, Check, Circle, Clock, Eye, Instagram, Mail, MapPin, MousePointerClick, Share2, Bell } from "lucide-react";
import { SEMINAR_HOST_TIERS, type SeminarTierId } from "@/config/seminars";
import { clickRate, PROMOTION_STATUS_LABEL, type PromotionItem, type TimelineEntry } from "@/lib/seminars/promotion";
import type { NetworkReach, SeminarPerformance } from "@/lib/seminars/network";
import { TierBadge } from "@/components/seminars/TierBadge";
import { CopyButton } from "@/components/seminars/CopyButton";

const STATUS_STYLE: Record<PromotionItem["status"], string> = {
  live: "bg-emerald-100 text-emerald-900",
  done: "bg-neuro-navy text-white",
  scheduled: "bg-sky-100 text-sky-900",
  pending: "bg-amber-100 text-amber-900",
  not_included: "bg-gray-100 text-gray-500",
};

function StatusIcon({ status }: { status: PromotionItem["status"] }) {
  if (status === "live" || status === "done") return <Check className="h-4 w-4" aria-hidden />;
  if (status === "scheduled") return <Clock className="h-4 w-4" aria-hidden />;
  return <Circle className="h-4 w-4" aria-hidden />;
}

const CHANNEL_ICON: Record<TimelineEntry["channel"], React.ReactNode> = {
  Website: <MapPin className="h-4 w-4" aria-hidden />,
  Instagram: <Instagram className="h-4 w-4" aria-hidden />,
  Email: <Mail className="h-4 w-4" aria-hidden />,
  Report: <BarChart3 className="h-4 w-4" aria-hidden />,
};

function longDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

function ExampleTag() {
  return <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[10px] font-black uppercase tracking-widest text-amber-900">Example data</span>;
}

export type HostPromotionPanelProps = {
  title: string;
  dates: string;
  place: string;
  tierId: SeminarTierId;
  items: PromotionItem[];
  timeline: TimelineEntry[];
  performance: SeminarPerformance;
  reach: NetworkReach | null;
  eventUrl: string;
  trackedUrl: string;
  /** True when statuses and numbers are example data (preview fixture). */
  example: boolean;
  upcoming: boolean;
  publicPageHref: string;
};

export function HostPromotionPanel(props: HostPromotionPanelProps) {
  const tier = SEMINAR_HOST_TIERS[props.tierId];
  const included = props.items.filter((item) => item.status !== "not_included");
  const doneCount = included.filter((item) => item.status === "live" || item.status === "done").length;
  const rate = clickRate(props.performance.views, props.performance.registerClicks);
  const maxState = Math.max(1, ...props.performance.clicksByState.map((row) => row.clicks));
  const captionA = `${props.title} is on NeuroChiro. ${props.dates}, ${props.place}. Details and registration: ${props.eventUrl}`;
  const captionB = `Doctors, save the date: ${props.title}, ${props.dates} in ${props.place}. Register here: ${props.trackedUrl}`;
  const badge = props.tierId === "boost" || props.tierId === "full_launch";

  return (
    <div data-host-promotion className="space-y-6">
      <section className="rounded-3xl bg-neuro-navy p-6 text-white md:p-8">
        <p className="text-xs font-black uppercase tracking-widest text-white/60">Your promotion</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-black text-white md:text-4xl">{props.title}</h1>
          {badge ? <TierBadge label="Featured" tier={tier.name} /> : null}
        </div>
        <p className="mt-2 text-white/75">{props.dates} · {props.place}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-4"><p className="text-xs font-bold uppercase tracking-widest text-white/60">Tier</p><p className="mt-1 text-2xl font-black text-white">{tier.name}</p><p className="text-sm text-white/60">${tier.priceUsd.toLocaleString("en-US")}{tier.mode === "subscription" ? " a year" : ""}</p></div>
          <div className="rounded-2xl bg-white/10 p-4"><p className="text-xs font-bold uppercase tracking-widest text-white/60">Delivered so far{props.example ? <ExampleTag /> : null}</p><p className="mt-1 text-2xl font-black text-white">{doneCount} of {included.length}</p><div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-neuro-orange" style={{ width: `${Math.round((doneCount / Math.max(1, included.length)) * 100)}%` }} /></div></div>
          <div className="rounded-2xl bg-white/10 p-4"><p className="text-xs font-bold uppercase tracking-widest text-white/60">Public page</p><Link href={props.publicPageHref} className="mt-1 inline-flex min-h-11 items-center text-lg font-black text-neuro-orange">Open event page</Link></div>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
        <h2 className="text-xl font-black text-neuro-navy">What&apos;s included, and where it stands{props.example ? <ExampleTag /> : null}</h2>
        <ul className="mt-4 divide-y divide-black/5">
          {props.items.map((item) => (
            <li key={item.key} data-promo-item={item.key} data-status={item.status} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${item.status === "not_included" ? "opacity-60" : ""}`}>
              <div className="min-w-0">
                <p className="font-bold text-neuro-navy">{item.label}</p>
                <p className="text-sm text-gray-600">{item.detail}</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${STATUS_STYLE[item.status]}`}>
                <StatusIcon status={item.status} />{PROMOTION_STATUS_LABEL[item.status]}
              </span>
            </li>
          ))}
        </ul>
        {props.tierId !== "full_launch" ? (
          <p className="mt-4 text-sm text-gray-600">Want more reach? Add a featured slot ($99 per 30 days), 2 extra stories ($150), a dedicated email ($250), or an Instagram Live ($500). <Link href="/seminars/host#add-ons" className="font-bold text-neuro-orange-ink">See add-ons</Link></p>
        ) : null}
      </section>

      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
        <h2 className="flex items-center gap-2 text-xl font-black text-neuro-navy"><CalendarClock className="h-5 w-5 text-neuro-orange-ink" aria-hidden />Promotion calendar</h2>
        <p className="mt-1 text-sm text-gray-600">When each piece goes out, counted back from your start date. We confirm exact dates with you.</p>
        <ol className="mt-5 space-y-0">
          {props.timeline.map((entry, index) => (
            <li key={`${entry.key}-${entry.date}`} className="relative flex gap-4 pb-5">
              {index < props.timeline.length - 1 ? <span className="absolute left-[19px] top-10 h-full w-0.5 bg-neuro-orange/20" aria-hidden /> : null}
              <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neuro-cream text-neuro-orange-ink ring-1 ring-black/5">{CHANNEL_ICON[entry.channel]}</span>
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">{longDate(entry.date)}</p>
                <p className="font-bold text-neuro-navy">{entry.label}</p>
                <p className="text-xs text-gray-500">{entry.channel}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
        <h2 className="text-xl font-black text-neuro-navy">{props.upcoming ? "Results so far" : "Post-event report"}{props.example ? <ExampleTag /> : null}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Metric icon={<Eye className="h-5 w-5" aria-hidden />} label="Page views" value={props.performance.views.toLocaleString("en-US")} />
          <Metric icon={<MousePointerClick className="h-5 w-5" aria-hidden />} label="Register clicks" value={props.performance.registerClicks.toLocaleString("en-US")} />
          <Metric icon={<Bell className="h-5 w-5" aria-hidden />} label="Reminder signups" value={props.performance.rsvps.toLocaleString("en-US")} />
          <Metric icon={<BarChart3 className="h-5 w-5" aria-hidden />} label="Click rate" value={rate == null ? "No views yet" : `${rate}%`} />
        </div>
        {props.performance.clicksByState.length ? (
          <div className="mt-6">
            <h3 className="font-black text-neuro-navy">Where interested doctors practice</h3>
            <p className="text-sm text-gray-600">Register clicks from signed-in NeuroChiro doctors, by state.</p>
            <ul className="mt-3 space-y-2">
              {props.performance.clicksByState.map((row) => (
                <li key={row.state} className="flex items-center gap-3 text-sm">
                  <span className="w-8 font-black text-neuro-navy">{row.state}</span>
                  <span className="h-3 flex-1 rounded-full bg-neuro-cream"><span className="block h-3 rounded-full bg-neuro-orange-ink" style={{ width: `${Math.round((row.clicks / maxState) * 100)}%` }} /></span>
                  <span className="w-8 text-right font-bold text-gray-700">{row.clicks}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {props.reach && props.reach.inState != null ? (
          <p className="mt-6 rounded-2xl bg-neuro-cream p-4 text-sm text-neuro-navy">
            <b>{props.reach.inState}</b> doctors in the NeuroChiro directory practice in {props.reach.state}
            {props.reach.nearby != null && props.reach.nearbyStates.length ? <>, and <b>{props.reach.nearby}</b> more in {props.reach.nearbyStates.join(", ")}</> : null}. Live count from the directory today.
          </p>
        ) : null}
      </section>

      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
        <h2 className="flex items-center gap-2 text-xl font-black text-neuro-navy"><Share2 className="h-5 w-5 text-neuro-orange-ink" aria-hidden />Share kit</h2>
        <p className="mt-1 text-sm text-gray-600">Use your tracked link everywhere so every click lands in your report.</p>
        <div className="mt-4 space-y-3">
          <ShareRow label="Event page" value={props.eventUrl} />
          <ShareRow label="Tracked registration link" value={props.trackedUrl} />
          <ShareRow label="Caption for your page" value={captionA} />
          <ShareRow label="Caption for stories" value={captionB} />
        </div>
      </section>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-neuro-cream p-4">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500"><span className="text-neuro-orange-ink">{icon}</span>{label}</p>
      <p className="mt-2 text-2xl font-black text-neuro-navy">{value}</p>
    </div>
  );
}

function ShareRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-black/5 p-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-black uppercase tracking-widest text-gray-500">{label}</p>
        <p className="break-words text-sm text-neuro-navy">{value}</p>
      </div>
      <CopyButton text={value} />
    </div>
  );
}
