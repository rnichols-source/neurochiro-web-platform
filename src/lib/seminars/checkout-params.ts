import { SEMINAR_CONFIG, SEMINAR_HOST_TIERS, seminarPriceId, type SeminarAddonId, type SeminarTierId } from "../../config/seminars.ts";
import { addonPrice, tierPrice } from "./host-pricing.ts";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://www.neurochiro.co";

export function buildTicketCheckoutSession(input: {
  slug: string;
  title: string;
  ticketName: string;
  currency: string;
  unitAmountCents: number;
  email: string;
  registrationId: string;
  seminarId: string;
  now?: number;
}) {
  const now = input.now ?? Date.now();
  const holdSeconds = SEMINAR_CONFIG.seatHoldMinutes * 60;
  return {
    mode: "payment" as const,
    customer_email: input.email,
    client_reference_id: input.registrationId,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: input.currency.toLowerCase(),
          unit_amount: input.unitAmountCents,
          product_data: { name: `${input.title}: ${input.ticketName}` },
        },
      },
    ],
    metadata: {
      type: "seminar_ticket",
      registration_id: input.registrationId,
      seminar_id: input.seminarId,
    },
    success_url: `${SITE}/seminars/${input.slug}/registered?session_id={CHECKOUT_SESSION_ID}&registration=${input.registrationId}`,
    cancel_url: `${SITE}/seminars/${input.slug}?canceled=1`,
    expires_at: Math.floor(now / 1000) + holdSeconds + 120,
  };
}

export function buildPackageCheckoutSession(input: {
  packageId: SeminarTierId;
  email: string;
  userId: string;
  isPro?: boolean;
  env?: (name: string) => string | undefined;
}) {
  const tier = SEMINAR_HOST_TIERS[input.packageId];
  if (!tier) return { error: "Unknown host package." as const };
  const price = tierPrice(input.packageId, Boolean(input.isPro), input.env);
  if (!price.priceId) return { error: "Package pricing is not configured yet." as const };
  const mode = tier.mode === "subscription" ? "subscription" as const : "payment" as const;
  const metadata = {
    type: "seminar_package",
    package_id: input.packageId,
    host_user_id: input.userId,
    member_price: price.memberPrice ? "true" : "false",
    business: "neurochiro",
    area: "seminars",
  };
  return {
    mode,
    customer_email: input.email,
    client_reference_id: input.userId,
    line_items: [{ price: price.priceId, quantity: 1 }],
    metadata,
    subscription_data: mode === "subscription" ? { metadata } : undefined,
    success_url: `${SITE}/doctor/seminars?package=success`,
    cancel_url: `${SITE}/seminars/host?canceled=1`,
  };
}

export function buildAddonCheckoutSession(input: {
  addonId: SeminarAddonId;
  email: string;
  userId: string;
  seminarId?: string | null;
  slug?: string | null;
  env?: (name: string) => string | undefined;
}) {
  const price = addonPrice(input.addonId, input.env);
  if (!price.priceId) return { error: "Add-on pricing is not configured yet." as const };
  return {
    mode: "payment" as const,
    customer_email: input.email,
    client_reference_id: input.userId,
    line_items: [{ price: price.priceId, quantity: 1 }],
    metadata: {
      type: "seminar_addon",
      addon_id: input.addonId,
      host_user_id: input.userId,
      seminar_id: input.seminarId || "",
      business: "neurochiro",
      area: "seminars",
    },
    success_url: input.slug ? `${SITE}/seminars/${input.slug}?addon=success` : `${SITE}/doctor/seminars?addon=success`,
    cancel_url: `${SITE}/seminars/host?canceled=1`,
  };
}

export function buildFeaturedCheckoutSession(input: {
  seminarId: string;
  slug: string;
  email: string;
  userId: string;
  env?: (name: string) => string | undefined;
}) {
  const priceId = (input.env || seminarPriceId)(SEMINAR_CONFIG.featuredAddon.stripePriceEnv);
  if (!priceId) return { error: "Featured placement pricing is not configured yet." as const };
  return {
    mode: "payment" as const,
    customer_email: input.email,
    line_items: [{ price: priceId, quantity: 1 }],
    metadata: {
      type: "seminar_featured",
      seminar_id: input.seminarId,
      host_user_id: input.userId,
      business: "neurochiro",
      area: "seminars",
    },
    success_url: `${SITE}/seminars/${input.slug}?featured=success`,
    cancel_url: `${SITE}/seminars/${input.slug}?canceled=1`,
  };
}
