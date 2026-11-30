import { SEMINAR_HOST_TIERS, type SeminarTierId } from "../../config/seminars.ts";
import { timezoneForCity, zonedIso } from "./dates.ts";
import { countryCode, currencyForCountry } from "./format.ts";
import { seminarSlug } from "./slug.ts";
import { isTierId } from "./host-pricing.ts";

export type AdminListingInput = {
  title: string;
  description?: string;
  tagline?: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  startTime?: string; // HH:MM
  endTime?: string;
  city?: string;
  state?: string;
  country?: string;
  venueName?: string;
  venueAddress?: string;
  format?: string;
  registrationLink: string;
  priceFrom?: number | null;
  currency?: string;
  instructorName?: string;
  hostName?: string;
  hostSlug?: string;
  imageUrl?: string;
  ceHours?: number | null;
  topics?: string[];
  tier: string;
  paymentStatus?: string;
  publish: boolean;
};

export const ADMIN_PAYMENT_STATUSES = ["paid", "founding_free", "host_partner_credit", "exempt", "pending"] as const;

export function validateAdminListing(input: AdminListingInput): string | null {
  if (!input.title?.trim()) return "Title is required.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate || "")) return "Start date is required (YYYY-MM-DD).";
  if (input.endDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.endDate)) return "End date must be YYYY-MM-DD.";
  if (input.endDate && input.endDate < input.startDate) return "End date is before the start date.";
  if (!/^https:\/\//i.test(input.registrationLink || "")) return "Registration link must start with https://";
  if (!isTierId(input.tier) || input.tier === "host_partner") return "Pick Listed, Boost, or Full Launch for the listing.";
  if (input.paymentStatus && !(ADMIN_PAYMENT_STATUSES as readonly string[]).includes(input.paymentStatus)) return "Unknown payment status.";
  return null;
}

function formatDates(start: string, end: string): string {
  const fmt = (value: string, withYear: boolean) => new Date(`${value}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" });
  if (start === end) return fmt(start, true);
  return `${fmt(start, false)} to ${fmt(end, true)}`;
}

/** Row for public.seminars, built from the admin form. Publishing sets is_approved AND status=published. */
export function buildAdminSeminarRow(input: AdminListingInput, now: number = Date.now()) {
  const tierId = input.tier as SeminarTierId;
  const tier = SEMINAR_HOST_TIERS[tierId];
  const end = input.endDate || input.startDate;
  const city = input.city?.trim() || null;
  const country = input.country?.trim() || null;
  const timezone = timezoneForCity(city, country);
  const year = input.startDate.slice(0, 4);
  const featuredDays = tier.featuredDays;
  const featuredUntil = featuredDays ? new Date(now + featuredDays * 24 * 60 * 60 * 1000).toISOString() : null;
  const format = input.format === "virtual" || input.format === "hybrid" ? input.format : "in_person";
  const location = [city, input.state?.trim(), country].filter(Boolean).join(", ") || null;
  const hostName = input.hostName?.trim();
  return {
    title: input.title.trim(),
    slug: seminarSlug(input.title, city, year),
    description: input.description?.trim() || null,
    tagline: input.tagline?.trim() || null,
    dates: formatDates(input.startDate, end),
    starts_at: zonedIso(input.startDate, input.startTime || "09:00", timezone),
    ends_at: zonedIso(end, input.endTime || "17:00", timezone),
    start_time: input.startTime || null,
    end_time: input.endTime || null,
    timezone,
    city,
    state: input.state?.trim() || null,
    country,
    country_code: countryCode(country) || null,
    location,
    venue_name: input.venueName?.trim() || null,
    venue_address: input.venueAddress?.trim() || null,
    format,
    registration_link: input.registrationLink.trim(),
    registration_mode: "external",
    price_from: input.priceFrom ?? null,
    price: input.priceFrom ?? null,
    currency: (input.currency?.trim() || currencyForCountry(country)).toUpperCase(),
    instructor_name: input.instructorName?.trim() || null,
    hosts: hostName ? [{ name: hostName, slug: input.hostSlug?.trim() || "" }] : null,
    image_url: input.imageUrl?.trim() || null,
    ce_hours: input.ceHours ?? null,
    topics: input.topics?.length ? input.topics : null,
    target_audience: ["Doctors", "Students"],
    listing_tier: tierId,
    payment_status: input.paymentStatus || "pending",
    is_featured: featuredDays > 0,
    featured_until: featuredUntil,
    is_approved: input.publish,
    status: input.publish ? "published" : "draft",
    is_past: false,
  };
}
