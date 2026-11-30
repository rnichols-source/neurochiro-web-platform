/**
 * Seminar host pricing (approved Nov 30, 2026).
 *
 * Each tier and add-on reads its Stripe price ID from the env var named here.
 * A tier with no env var set shows "Coming soon" on /seminars/host.
 * Pro members pay a separate member price (its own env var), not a coupon.
 */
export const SEMINAR_HOST_TIERS = {
  listed: {
    id: "listed",
    name: "Listed",
    priceUsd: 99,
    memberPriceUsd: 49,
    listings: 1,
    boosts: 0,
    featuredDays: 0,
    months: null,
    mode: "payment",
    stripePriceEnv: "STRIPE_SEMINAR_LISTED_PRICE_ID",
    stripeMemberPriceEnv: "STRIPE_SEMINAR_LISTED_MEMBER_PRICE_ID",
    lookupKey: "seminar_listed_v2",
    memberLookupKey: "seminar_listed_member_v2",
    blurb: "Get on the board.",
    includes: [
      "Reviewed event page on neurochiro.co/seminars, set up for you",
      "Speaker pages",
      "Map pin",
      "Tracked registration link",
      "A spot in the weekly \"Seminars coming up\" Instagram story roundup",
      "Post-event report: page views and registration clicks",
    ],
  },
  boost: {
    id: "boost",
    name: "Boost",
    priceUsd: 399,
    memberPriceUsd: 349,
    listings: 1,
    boosts: 1,
    featuredDays: 30,
    months: null,
    mode: "payment",
    stripePriceEnv: "STRIPE_SEMINAR_BOOST_PRICE_ID",
    stripeMemberPriceEnv: "STRIPE_SEMINAR_BOOST_MEMBER_PRICE_ID",
    lookupKey: "seminar_boost_v2",
    memberLookupKey: "seminar_boost_member_v2",
    blurb: "Everything in Listed, plus real promotion.",
    includes: [
      "Everything in Listed",
      "30 days in a featured slot",
      "1 Instagram feed post",
      "2 Instagram stories with a link",
      "A mention in the member email roundup",
      "A mention in the student channels",
    ],
  },
  full_launch: {
    id: "full_launch",
    name: "Full Launch",
    priceUsd: 999,
    memberPriceUsd: null,
    listings: 1,
    boosts: 0,
    featuredDays: 60,
    months: null,
    mode: "payment",
    monthlyCap: 2,
    stripePriceEnv: "STRIPE_SEMINAR_FULL_LAUNCH_PRICE_ID",
    stripeMemberPriceEnv: null,
    lookupKey: "seminar_full_launch_v2",
    memberLookupKey: null,
    blurb: "Our biggest push. Only 2 a month.",
    includes: [
      "Everything in Boost",
      "1 Reel",
      "A 20 to 30 minute Instagram Live or interview",
      "A Spotlight feature",
      "A dedicated member email",
      "60 days in a featured slot instead of 30",
      "3 countdown stories",
      "A booth mention if a NeuroChiro booth falls in your window",
      "A fuller post-event report",
    ],
  },
  host_partner: {
    id: "host_partner",
    name: "Host Partner",
    priceUsd: 1490,
    memberPriceUsd: null,
    listings: 6,
    boosts: 3,
    featuredDays: 0,
    months: 12,
    mode: "subscription",
    stripePriceEnv: "STRIPE_SEMINAR_HOST_PARTNER_PRICE_ID",
    stripeMemberPriceEnv: null,
    lookupKey: "seminar_host_partner_yearly_v2",
    memberLookupKey: null,
    blurb: "For hosts who run seminars all year.",
    includes: [
      "6 Listed seminars in 12 months",
      "3 Boosts to use on any of them",
      "Billed yearly",
    ],
  },
} as const;

export const SEMINAR_HOST_ADDONS = {
  featured: {
    id: "featured",
    name: "Featured slot (30 days)",
    priceUsd: 99,
    featuredDays: 30,
    stripePriceEnv: "STRIPE_SEMINAR_ADDON_FEATURED_PRICE_ID",
    lookupKey: "seminar_addon_featured_30d_v2",
  },
  stories: {
    id: "stories",
    name: "2 more Instagram stories",
    priceUsd: 150,
    featuredDays: 0,
    stripePriceEnv: "STRIPE_SEMINAR_ADDON_STORIES_PRICE_ID",
    lookupKey: "seminar_addon_stories_v2",
  },
  email: {
    id: "email",
    name: "Dedicated member email",
    priceUsd: 250,
    featuredDays: 0,
    stripePriceEnv: "STRIPE_SEMINAR_ADDON_EMAIL_PRICE_ID",
    lookupKey: "seminar_addon_email_v2",
  },
  ig_live: {
    id: "ig_live",
    name: "Instagram Live or interview",
    priceUsd: 500,
    featuredDays: 0,
    stripePriceEnv: "STRIPE_SEMINAR_ADDON_IG_LIVE_PRICE_ID",
    lookupKey: "seminar_addon_ig_live_v2",
  },
} as const;

/** Founding hosts get their first listing free through Mar 31, 2027, 11:59 PM ET (EDT, UTC-4). */
export const SEMINAR_FOUNDING_FREE_UNTIL = "2027-04-01T03:59:59.999Z";

export const SEMINAR_CONFIG = {
  tiers: SEMINAR_HOST_TIERS,
  addons: SEMINAR_HOST_ADDONS,
  recommendedTier: "boost" as const,
  foundingFreeUntil: SEMINAR_FOUNDING_FREE_UNTIL,
  // Kept so the "featured" rail logic and old references keep a single source of truth.
  featuredAddon: SEMINAR_HOST_ADDONS.featured,
  proFreeSeminarsPerYear: 0,
  adminHosts: {
    slugs: ["raymond-nichols"],
    names: ["raymond nichols", "dr raymond nichols", "dr. raymond nichols"],
  },
  defaultMemberDiscountPct: 10,
  platformFeePct: 7,
  payoutDelayDaysAfterEvent: 3,
  seatHoldMinutes: 30,
  reminderOffsetsHours: [168, 24, 2],
  topics: ["adjusting", "communication", "practice-growth", "pediatrics-prenatal", "neurology", "philosophy", "students", "business"],
} as const;

export type SeminarTierId = keyof typeof SEMINAR_HOST_TIERS;
export type SeminarAddonId = keyof typeof SEMINAR_HOST_ADDONS;
/** @deprecated use SeminarTierId */
export type SeminarPackageId = SeminarTierId;

export function seminarPriceId(envName: string | null | undefined): string | undefined {
  if (!envName) return undefined;
  return process.env[envName] || undefined;
}
