"use server";

import { redirect } from "next/navigation";
import { stripe } from "@/lib/stripe";
import { createServerSupabase } from "@/lib/supabase-server";
import { checkoutConsentParams } from "@/lib/membership-agreement/checkout-consent";
import { AGREEMENT_VERSION } from "@/lib/membership-agreement/text";
import {
  isDoctorPlanId,
  membershipCallUrl,
  planPriceId,
  upgradeCheckoutFields,
  type BillingCycle,
} from "@/lib/membership-levels";
import type { DoctorCurrency } from "@/lib/applications/prices";

function isNextRedirect(error: unknown): boolean {
  return typeof error === "object"
    && error !== null
    && "digest" in error
    && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT");
}

export async function startUpgradeCheckout(formData: FormData) {
  const planValue = String(formData.get("plan") || "");
  const billingValue = String(formData.get("billing") || "monthly");
  const billing: BillingCycle = billingValue === "annual" ? "annual" : "monthly";
  const requested = String(formData.get("currency") || "USD").trim().toUpperCase();
  const currency: DoctorCurrency = ["USD", "CAD", "AUD", "GBP", "NZD", "EUR", "AED"].includes(requested)
    ? requested as DoctorCurrency
    : "USD";
  const callUrl = membershipCallUrl();
  if (!isDoctorPlanId(planValue)) redirect(callUrl);

  const priceId = planPriceId(planValue, billing);
  if (!priceId) redirect(planValue === "member" ? "/get-started?source=pricing_member" : callUrl);

  let userId: string | null = null;
  try {
    const supabase = createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id || null;
  } catch {
    userId = null;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://neurochiro.co";
  const fields = upgradeCheckoutFields({
    plan: planValue,
    billing,
    priceId,
    userId,
    siteUrl,
    currency,
  });

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      ...checkoutConsentParams(billing),
      ...fields,
      metadata: {
        ...fields.metadata,
        agreement_terms_version: AGREEMENT_VERSION,
      },
      subscription_data: {
        metadata: {
          ...fields.subscription_data.metadata,
          agreement_terms_version: AGREEMENT_VERSION,
        },
      },
    });
    if (session.url) redirect(session.url);
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    console.error("[membership plan checkout]");
  }
  redirect("/pricing/doctors?checkout=unavailable");
}
