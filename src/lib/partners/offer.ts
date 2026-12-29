/** Approved NeuroChiro Partner offer. Public pages read prices and copy from here. */

export const PARTNER_CALL_URL = "https://calendly.com/drray-neurochirodirectory/neurochiro-partnership-call";
export const PARTNER_CALL_CTA = "Book a 15-minute partnership call";
export const PARTNER_SITE_URL = "https://www.neurochiro.co";

/** Approved network size from the Dec 29, 2026 partner sheet. Used when a live count is unavailable. */
export const PARTNER_NETWORK_FALLBACK = 171;

export const PARTNER_PACKAGE = {
  name: "NeuroChiro Partner",
  monthlyPrice: "$500",
  monthlyPer: " / month",
  annualPrice: "$5,000",
  annualPer: " / year",
  annualNote: "Paid up front, save $1,000",
  monthlyNote: "Start with a 6-month trial",
  summary: "One package with everything included, for brands that want steady, ongoing exposure to our doctors.",
} as const;

export const PARTNER_INCLUDES = [
  { cadence: "Always on", detail: "Your partner page on neurochiro.co, with a perk only our member doctors can use" },
  { cadence: "Every month", detail: "1 feature in the monthly doctor email" },
  { cadence: "Every other week", detail: "1 post or story on NeuroChiro's social media pages promoting your business, for a total of 2 a month" },
  { cadence: "Every quarter", detail: "1 guest spot on The Weekly Adjustment, Dr. Ray's Instagram Live show" },
  { cadence: "Every quarter", detail: "1 live demo on Zoom for our member doctors, with the replay shared afterward" },
  { cadence: "Every quarter", detail: "1 results report from your tracking link, showing clicks and doctor requests" },
] as const;

export const PARTNER_TERMS = [
  "Monthly partners start with a 6-month trial.",
  "After the trial, continue month to month with 30 days' notice.",
  "Annual partners pay for 12 months up front and save $1,000.",
  "NeuroChiro Partner is non-exclusive, so doctors hear from more than one voice.",
] as const;

export const PARTNER_EXTRAS = [
  {
    name: "Live Lecture",
    detail: "A one-hour Zoom lecture to our member doctors, with time for their questions",
    price: "$1,000",
  },
  {
    name: "Category Lock",
    detail: "Be the only partner in one narrow product lane for 12 months, such as adjusting tables, scanning tech or AI reception software",
    price: "From $15,000 / year",
  },
] as const;

export const PARTNER_PROTECT =
  "Doctor contact lists are never sold or shared. Partners only hear from doctors who choose to connect with them, and Dr. Ray makes those introductions personally.";

export const PARTNER_INTRO =
  "NeuroChiro is a community and directory of nervous system chiropractors. As a partner, your brand is introduced to our member doctors through education and personal introductions from Dr. Ray, never through ad blasts.";

export const PARTNER_HEADLINE = "Partner with NeuroChiro";
export const PARTNER_SUBHEAD = "One simple way to get your brand in front of nervous system chiropractors.";

export function partnerNetworkLabel(count: number): string {
  return `${count} doctors on paid membership`;
}
