import { SEMINAR_CONFIG, SEMINAR_HOST_ADDONS, SEMINAR_HOST_TIERS, seminarPriceId, type SeminarAddonId, type SeminarTierId } from "../../config/seminars.ts";

export const TIER_IDS = Object.keys(SEMINAR_HOST_TIERS) as SeminarTierId[];
export const ADDON_IDS = Object.keys(SEMINAR_HOST_ADDONS) as SeminarAddonId[];

export function isTierId(value: unknown): value is SeminarTierId {
  return typeof value === "string" && (TIER_IDS as string[]).includes(value);
}

export function isAddonId(value: unknown): value is SeminarAddonId {
  return typeof value === "string" && (ADDON_IDS as string[]).includes(value);
}

export type TierPrice = {
  tierId: SeminarTierId;
  amountUsd: number;
  envName: string;
  priceId: string | undefined;
  memberPrice: boolean;
};

/**
 * Which Stripe price a host pays for a tier.
 * Pro members get the separate member price when the tier has one
 * (Listed $49, Boost $349). Other tiers ignore membership.
 */
export function tierPrice(tierId: SeminarTierId, isPro: boolean, env: (name: string) => string | undefined = seminarPriceId): TierPrice {
  const tier = SEMINAR_HOST_TIERS[tierId];
  if (isPro && tier.memberPriceUsd != null && tier.stripeMemberPriceEnv) {
    return { tierId, amountUsd: tier.memberPriceUsd, envName: tier.stripeMemberPriceEnv, priceId: env(tier.stripeMemberPriceEnv), memberPrice: true };
  }
  return { tierId, amountUsd: tier.priceUsd, envName: tier.stripePriceEnv, priceId: env(tier.stripePriceEnv), memberPrice: false };
}

export function addonPrice(addonId: SeminarAddonId, env: (name: string) => string | undefined = seminarPriceId) {
  const addon = SEMINAR_HOST_ADDONS[addonId];
  return { addonId, amountUsd: addon.priceUsd, envName: addon.stripePriceEnv, priceId: env(addon.stripePriceEnv) };
}

/** True through Mar 31, 2027, 11:59 PM ET. */
export function foundingWindowOpen(now: number = Date.now()): boolean {
  return now <= new Date(SEMINAR_CONFIG.foundingFreeUntil).getTime();
}

/**
 * A host qualifies for the founding free listing when the window is open
 * and they have never had a host package (paid, free, or set up by an admin).
 */
export function foundingEligible(input: { priorPackages: number; now?: number }): boolean {
  return foundingWindowOpen(input.now) && input.priorPackages === 0;
}

function etParts(at: number) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit" }).formatToParts(new Date(at));
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return { year, month };
}

function etOffsetMinutes(at: number): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", timeZoneName: "shortOffset" })
    .formatToParts(new Date(at))
    .find((part) => part.type === "timeZoneName")?.value || "GMT-5";
  const match = name.match(/GMT([+-]\d+)(?::(\d+))?/);
  if (!match) return -300;
  const hours = Number(match[1]);
  const minutes = Number(match[2] || 0);
  return hours * 60 + (hours < 0 ? -minutes : minutes);
}

function etMidnightUtc(year: number, month: number): number {
  const wall = Date.UTC(year, month - 1, 1);
  let utc = wall + 5 * 60 * 60 * 1000;
  for (let i = 0; i < 3; i++) {
    const next = wall - etOffsetMinutes(utc) * 60 * 1000;
    if (next === utc) break;
    utc = next;
  }
  return utc;
}

/** Start (inclusive) and end (exclusive) of the current calendar month in ET, as ISO strings. */
export function etMonthBounds(now: number = Date.now()): { start: string; end: string } {
  const { year, month } = etParts(now);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return {
    start: new Date(etMidnightUtc(year, month)).toISOString(),
    end: new Date(etMidnightUtc(nextYear, nextMonth)).toISOString(),
  };
}

export function fullLaunchSoldOut(soldThisMonth: number): boolean {
  return soldThisMonth >= SEMINAR_HOST_TIERS.full_launch.monthlyCap;
}

/** Package row values for a tier, written when a host pays or an admin sets one up. */
export function packageGrant(tierId: SeminarTierId, start: Date = new Date()) {
  const tier = SEMINAR_HOST_TIERS[tierId];
  const expires = tier.months ? new Date(start.getTime() + tier.months * 30 * 24 * 60 * 60 * 1000) : null;
  return {
    package_id: tierId,
    seminars_total: tier.listings,
    boosts_total: tier.boosts,
    featured_days: tier.featuredDays,
    starts_at: start.toISOString(),
    expires_at: expires ? expires.toISOString() : null,
  };
}

/** Legacy package ids from the $199 / $990 plans map onto the new tiers. */
export function normalizePackageId(value: string): SeminarTierId | `addon_${SeminarAddonId}` | null {
  if (isTierId(value)) return value;
  if (value === "single") return "listed";
  if (value === "annual") return "host_partner";
  if (value.startsWith("addon_") && isAddonId(value.slice(6))) return value as `addon_${SeminarAddonId}`;
  return null;
}
