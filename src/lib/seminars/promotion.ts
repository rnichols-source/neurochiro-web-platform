import { SEMINAR_HOST_TIERS, type SeminarTierId } from "../../config/seminars.ts";

/**
 * What a host's tier includes, item by item, and where each item stands.
 * Pure: no database access, so it runs in tests and on preview fixtures.
 */

export type PromotionStatus = "live" | "done" | "scheduled" | "pending" | "not_included";

export type PromotionItemKey =
  | "event_page"
  | "tracked_link"
  | "story_roundup"
  | "featured_spot"
  | "ig_post_stories"
  | "member_email_mention"
  | "reel"
  | "ig_live"
  | "dedicated_email"
  | "post_event_report";

export type PromotionItem = {
  key: PromotionItemKey;
  label: string;
  status: PromotionStatus;
  detail: string;
  /** Lowest tier that includes this item. */
  from: SeminarTierId;
};

const TIER_RANK: Record<SeminarTierId, number> = { listed: 1, host_partner: 1, boost: 2, full_launch: 3 };

const ITEMS: { key: PromotionItemKey; label: string; from: SeminarTierId }[] = [
  { key: "event_page", label: "Event page on neurochiro.co", from: "listed" },
  { key: "tracked_link", label: "Tracked registration link", from: "listed" },
  { key: "story_roundup", label: "Weekly \"Seminars coming up\" Instagram story roundup", from: "listed" },
  { key: "featured_spot", label: "30 days in a featured spot", from: "boost" },
  { key: "ig_post_stories", label: "Instagram post and stories", from: "boost" },
  { key: "member_email_mention", label: "Mention in the member email", from: "boost" },
  { key: "reel", label: "Reel", from: "full_launch" },
  { key: "ig_live", label: "Instagram Live or interview", from: "full_launch" },
  { key: "dedicated_email", label: "Dedicated member email", from: "full_launch" },
  { key: "post_event_report", label: "Post-event report: views and registrations", from: "listed" },
];

/** Map the seminars.listing_tier value (new tier ids or legacy values) to a tier. */
export function seminarTierFromListing(value: unknown): SeminarTierId | null {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === "listed" || raw === "boost" || raw === "full_launch" || raw === "host_partner") return raw;
  if (raw === "single" || raw === "free" || raw === "basic" || raw === "standard") return "listed";
  if (raw === "featured") return "boost";
  if (raw === "premium") return "full_launch";
  return null;
}

/** Host Partner listings are Listed seminars unless a Boost credit was spent on them. */
export function effectiveTier(tierId: SeminarTierId): Exclude<SeminarTierId, "host_partner"> {
  return tierId === "host_partner" ? "listed" : tierId;
}

export function tierIncludes(tierId: SeminarTierId, item: PromotionItemKey): boolean {
  const def = ITEMS.find((entry) => entry.key === item);
  if (!def) return false;
  return TIER_RANK[effectiveTier(tierId)] >= TIER_RANK[def.from];
}

/** Public badge for the event page and cards. Boost and Full Launch show "Featured". */
export function tierBadge(tierId: SeminarTierId | null, opts: { upcoming: boolean }): { label: string; tier: string } | null {
  if (!tierId || !opts.upcoming) return null;
  const tier = effectiveTier(tierId);
  if (tier === "boost" || tier === "full_launch") return { label: "Featured", tier: SEMINAR_HOST_TIERS[tier].name };
  return null;
}

function shortDate(iso: string, timeZone = "America/New_York"): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone }).format(new Date(iso));
}

export type PromotionInput = {
  tierId: SeminarTierId;
  published: boolean;
  upcoming: boolean;
  hasRegistrationLink: boolean;
  featuredUntil: string | null;
  featuredDays?: number;
  /** Per-item overrides recorded by the NeuroChiro team (or a preview fixture). */
  overrides?: Partial<Record<PromotionItemKey, { status: PromotionStatus; detail?: string }>>;
  now?: number;
};

export function promotionItems(input: PromotionInput): PromotionItem[] {
  const now = input.now ?? Date.now();
  const featuredDays = input.featuredDays ?? 30;
  return ITEMS.map((def) => {
    const base = { key: def.key, label: def.label, from: def.from };
    if (!tierIncludes(input.tierId, def.key)) {
      return { ...base, status: "not_included" as const, detail: `Included with ${SEMINAR_HOST_TIERS[def.from].name}` };
    }
    const override = input.overrides?.[def.key];
    if (override) return { ...base, status: override.status, detail: override.detail || defaultDetail(override.status) };
    switch (def.key) {
      case "event_page":
        if (!input.published) return { ...base, status: "pending" as const, detail: "In review. We email you when it is live." };
        return input.upcoming
          ? { ...base, status: "live" as const, detail: "Published and searchable" }
          : { ...base, status: "done" as const, detail: "Event has ended. The page stays up as a past event." };
      case "tracked_link":
        return input.hasRegistrationLink
          ? { ...base, status: input.upcoming ? "live" as const : "done" as const, detail: "Every Register click is counted" }
          : { ...base, status: "pending" as const, detail: "Add your registration URL so we can track clicks" };
      case "featured_spot": {
        if (!input.featuredUntil) return { ...base, status: "scheduled" as const, detail: "Dates set when the listing goes live" };
        const end = new Date(input.featuredUntil).getTime();
        const start = end - featuredDays * 86400000;
        const range = `${shortDate(new Date(start).toISOString())} to ${shortDate(input.featuredUntil)}`;
        if (now < start) return { ...base, status: "scheduled" as const, detail: range };
        if (now <= end) return { ...base, status: "live" as const, detail: range };
        return { ...base, status: "done" as const, detail: range };
      }
      case "post_event_report":
        return input.upcoming
          ? { ...base, status: "scheduled" as const, detail: "Sent within a week after the event" }
          : { ...base, status: "done" as const, detail: "Numbers below" };
      default:
        return input.upcoming
          ? { ...base, status: "scheduled" as const, detail: "We confirm the date with you" }
          : { ...base, status: "done" as const, detail: "Completed" };
    }
  });
}

function defaultDetail(status: PromotionStatus): string {
  if (status === "live") return "Live now";
  if (status === "done") return "Completed";
  if (status === "scheduled") return "Scheduled";
  if (status === "pending") return "Waiting on details";
  return "";
}

export const PROMOTION_STATUS_LABEL: Record<PromotionStatus, string> = {
  live: "Live",
  done: "Done",
  scheduled: "Scheduled",
  pending: "Pending",
  not_included: "Not in your tier",
};

/** Registration click-through rate as a whole percent, or null with no views. */
export function clickRate(views: number, registrations: number): number | null {
  if (!views) return null;
  return Math.round((registrations / views) * 100);
}

/* ------------------------------------------------------------------ */
/* Promotion timeline: when each included item goes out.               */
/* Offsets are our planned cadence, counted back from the event start. */
/* The team confirms exact dates with the host.                        */
/* ------------------------------------------------------------------ */

export type TimelineEntry = {
  key: PromotionItemKey | "story_roundup_repeat";
  label: string;
  date: string; // YYYY-MM-DD
  channel: "Website" | "Instagram" | "Email" | "Report";
};

const TIMELINE_PLAN: { key: TimelineEntry["key"]; item: PromotionItemKey; label: string; daysBefore: number; channel: TimelineEntry["channel"] }[] = [
  { key: "event_page", item: "event_page", label: "Event page and tracked link go live", daysBefore: 45, channel: "Website" },
  { key: "featured_spot", item: "featured_spot", label: "Featured spot starts (30 days)", daysBefore: 30, channel: "Website" },
  { key: "reel", item: "reel", label: "Reel goes out", daysBefore: 28, channel: "Instagram" },
  { key: "story_roundup", item: "story_roundup", label: "Weekly story roundup (every week until the event)", daysBefore: 28, channel: "Instagram" },
  { key: "ig_post_stories", item: "ig_post_stories", label: "Instagram post and stories", daysBefore: 21, channel: "Instagram" },
  { key: "ig_live", item: "ig_live", label: "Instagram Live or interview with the host", daysBefore: 18, channel: "Instagram" },
  { key: "member_email_mention", item: "member_email_mention", label: "Mention in the member email", daysBefore: 14, channel: "Email" },
  { key: "dedicated_email", item: "dedicated_email", label: "Dedicated member email", daysBefore: 10, channel: "Email" },
  { key: "story_roundup_repeat", item: "story_roundup", label: "Final week story roundup", daysBefore: 6, channel: "Instagram" },
  { key: "post_event_report", item: "post_event_report", label: "Post-event report: views and registrations", daysBefore: -7, channel: "Report" },
];

function addDays(date: string, days: number): string {
  const ms = new Date(`${date}T12:00:00Z`).getTime() + days * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Planned dates for each included item. Items that would land in the past
 * (event listed late) are moved to today so the plan never shows missed dates.
 */
export function promotionTimeline(tierId: SeminarTierId, eventStart: string | null, now: number = Date.now(), listedOn?: string | null): TimelineEntry[] {
  if (!eventStart) return [];
  const today = new Date(now).toISOString().slice(0, 10);
  return TIMELINE_PLAN
    .filter((step) => tierIncludes(tierId, step.item))
    .map((step) => {
      const planned = step.key === "event_page" && listedOn ? listedOn.slice(0, 10) : addDays(eventStart, -step.daysBefore);
      const late = step.key !== "event_page" && step.daysBefore > 0 && planned < today && today < eventStart;
      const date = late ? today : planned;
      return { key: step.key, label: step.label, date, channel: step.channel };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/* ------------------------------------------------------------------ */
/* Host ROI: what a tier costs against the host's own ticket price.    */
/* No conversion rates are assumed; the host enters their own numbers. */
/* ------------------------------------------------------------------ */

export function breakEvenRegistrations(tierPriceUsd: number, ticketPriceUsd: number): number | null {
  if (!(ticketPriceUsd > 0)) return null;
  return Math.max(1, Math.ceil(tierPriceUsd / ticketPriceUsd));
}

export function hostReturn(tierPriceUsd: number, ticketPriceUsd: number, extraRegistrations: number) {
  const revenue = Math.max(0, ticketPriceUsd) * Math.max(0, Math.floor(extraRegistrations));
  const net = revenue - tierPriceUsd;
  const multiple = tierPriceUsd > 0 ? Math.round((revenue / tierPriceUsd) * 10) / 10 : null;
  return { revenue, net, multiple };
}

/** Example Full Launch calendar for an event 6 weeks from now, listed today. */
export function sampleFullLaunchTimeline(now: number = Date.now()): TimelineEntry[] {
  const start = new Date(now + 42 * 86400000).toISOString().slice(0, 10);
  return promotionTimeline("full_launch", start, now, new Date(now).toISOString().slice(0, 10));
}
