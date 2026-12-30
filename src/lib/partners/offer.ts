/** Approved NeuroChiro Partner offer. Public pages read prices and copy from here. */

export const PARTNER_CALL_URL = "https://calendly.com/drray-neurochirodirectory/neurochiro-partnership-call";
export const PARTNER_CALL_CTA = "Book a 15-minute partnership call";
export const PARTNER_SITE_URL = "https://www.neurochiro.co";

/** Approved network size from the Dec 30, 2026 partner sheet. Used when a live count is unavailable. */
export const PARTNER_NETWORK_FALLBACK = 171;

export type PartnerTierKey = "portal" | "growth" | "category-owner";

export type PartnerTier = {
  key: PartnerTierKey;
  name: string;
  recommended: boolean;
  monthlyPrice: string;
  monthlyPer: string;
  annualPrice: string;
  annualPer: string;
  annualNote: string;
  monthlyNote: string;
  bestFor: string;
  summary: string;
  includesLead: string | null;
  includes: readonly string[];
  terms: readonly string[];
};

export const PARTNER_TIERS: readonly PartnerTier[] = [
  {
    key: "portal",
    name: "Portal Partner",
    recommended: false,
    monthlyPrice: "$250",
    monthlyPer: " / month",
    annualPrice: "$2,500",
    annualPer: " / year",
    annualNote: "Paid up front, 2 months free",
    monthlyNote: "6-month minimum, then month to month",
    bestFor: "Smaller brands that want an always-on presence inside the network",
    summary: "Always-on presence inside the NeuroChiro doctor portal, with a member-only perk and warm doctor requests.",
    includesLead: null,
    includes: [
      "Dedicated partner page in the NeuroChiro doctor portal, with a member-only perk",
      "Built-in I am interested button that sends warm doctor requests to their inbox and partner portal",
      "Listed in the monthly NeuroChiro doctor email",
      "Live click and lead tracking in their partner portal, plus a quarterly summary",
    ],
    terms: [
      "Monthly: 6-month minimum, then month to month with 30 days' notice.",
      "Or 12 months paid up front at $2,500.",
    ],
  },
  {
    key: "growth",
    name: "Growth Partner",
    recommended: true,
    monthlyPrice: "$750",
    monthlyPer: " / month",
    annualPrice: "$7,500",
    annualPer: " / year",
    annualNote: "Paid up front, 2 months free",
    monthlyNote: "6-month minimum, then month to month",
    bestFor: "Brands that want to stay in front of doctors every week",
    summary: "Multi-channel distribution that keeps the brand in front of doctors every week.",
    includesLead: "Everything in Portal Partner",
    includes: [
      "Dedicated spotlight section in the monthly doctor email",
      "Weekly post or story on NeuroChiro's social media",
      "One dedicated Partner Spotlight feature per quarter: a branded post or carousel showing who they are, how nervous system chiropractors use it in practice, and their member-only perk",
      "Quarterly live Zoom demo for member doctors, with the replay posted in the doctor portal Events tab",
      "Quarterly guest spot on The Weekly Adjustment Instagram Live with Dr. Ray",
      "Featured badge and higher placement in the doctor portal",
    ],
    terms: [
      "Monthly: 6-month minimum, then month to month with 30 days' notice.",
      "Or 12 months paid up front at $7,500.",
    ],
  },
  {
    key: "category-owner",
    name: "Category Owner",
    recommended: false,
    monthlyPrice: "$2,000",
    monthlyPer: " / month",
    annualPrice: "$20,000",
    annualPer: " / year",
    annualNote: "Paid annually, 12-month agreement",
    monthlyNote: "Paid annually",
    bestFor: "Brands that want to own their product lane across the NeuroChiro network",
    summary: "Own your product lane across the NeuroChiro network. Only one brand per product lane.",
    includesLead: "Everything in Growth Partner",
    includes: [
      "12-month category lock that blocks direct competitors in their product lane",
      "Top placement in the doctor portal and lead sponsor slot in the monthly doctor email",
      "Monthly Partner Spotlight feature: a branded post or carousel on NeuroChiro social, plus top featured placement in the doctor portal",
      "One dedicated live lecture or co-branded doctor training, with permanent replay access in the doctor portal",
      "One dedicated video shoutout or co-branded reel from Dr. Ray each quarter",
      "First right of refusal when member doctors ask Dr. Ray for a recommendation in their category, plus first right of refusal at renewal",
    ],
    terms: [
      "12-month annual agreement, paid up front at $20,000.",
    ],
  },
] as const;

export const PARTNER_TERMS = [
  "Portal Partner and Growth Partner monthly plans have a 6-month minimum, then continue month to month with 30 days' notice.",
  "Portal Partner and Growth Partner can also pay 12 months up front and get 2 months free.",
  "Category Owner is a 12-month annual agreement, paid up front.",
  "Early partners lock in their rate for 12 months as the network grows.",
] as const;

export const PARTNER_PROTECT =
  "Doctor contact lists are never sold or shared. Partners only hear from doctors who choose to connect with them, and Dr. Ray makes those introductions personally.";

export const PARTNER_INTRO =
  "NeuroChiro is a community and directory of nervous system chiropractors. As a partner, your brand is introduced to our member doctors through education and personal introductions from Dr. Ray, never through ad blasts.";

export const PARTNER_HEADLINE = "Partner with NeuroChiro";
export const PARTNER_SUBHEAD = "Three plans for brands that want to reach nervous system chiropractors.";

export const PARTNER_LOCK_NOTE =
  "Early partners lock in their rate for 12 months as the network grows.";

export function partnerTierByKey(key: string): PartnerTier | null {
  return PARTNER_TIERS.find((tier) => tier.key === key) ?? null;
}

export function partnerNetworkLabel(count: number): string {
  return `${count} paying nervous system chiropractors`;
}

export function partnerLockNote(count: number): string {
  return `${PARTNER_LOCK_NOTE} Currently ${count} paying nervous system chiropractors.`;
}

export function partnerPlansSummary(): string {
  return PARTNER_TIERS.map((tier) => {
    if (tier.key === "category-owner") {
      return `${tier.name} is ${tier.monthlyPrice} a month, ${tier.annualPrice} a year, paid annually`;
    }
    return `${tier.name} is ${tier.monthlyPrice} a month or ${tier.annualPrice} a year`;
  }).join(". ") + ".";
}
