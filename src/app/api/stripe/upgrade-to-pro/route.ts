import { NextResponse } from "next/server";
import { stripe, PLANS } from "@/lib/stripe";
import { memberPriceId } from "@/lib/membership-levels";
import { activeUsdDoctorPlan } from "@/lib/pricing";
import { createServerSupabase } from "@/lib/supabase-server";
import { checkoutConsentParams } from "@/lib/membership-agreement/checkout-consent";
import { AGREEMENT_VERSION } from "@/lib/membership-agreement/text";

export async function POST(req: Request) {
  try {
    const supabase = createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { cycle = "monthly" } = body as { cycle?: "monthly" | "annual" };
    const userId = user.id;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://neurochiro.co";
    const billing = cycle === "annual" ? "annual" : "monthly";
    const configured = memberPriceId(billing);
    const legacy = billing === "annual" ? PLANS.doctor.annual.priceId : PLANS.doctor.monthly.priceId;
    const priceId = configured || legacy;
    const live = activeUsdDoctorPlan();
    const interval: "month" | "year" = billing === "annual" ? "year" : "month";
    const lineItem = priceId
      ? { price: priceId, quantity: 1 }
      : {
          price_data: {
            currency: "usd" as const,
            product_data: { name: "NeuroChiro Member" },
            unit_amount: billing === "annual" ? live.annualCents : live.monthlyCents,
            recurring: { interval },
          },
          quantity: 1,
        };

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      // Links the membership agreement at payment. The member signs it from their welcome email after paying.
      ...checkoutConsentParams(billing),
      line_items: [lineItem],
      success_url: `${siteUrl}/doctor/dashboard?upgraded=true`,
      cancel_url: `${siteUrl}/doctor/billing?canceled=true`,
      metadata: {
        userId,
        plan: "member",
        type: "doctor_membership_plan",
        tier: "pro",
        ...(priceId ? { priceId, planId: priceId } : {}),
        agreement_terms_version: AGREEMENT_VERSION,
      },
      subscription_data: {
        metadata: {
          userId,
          plan: "member",
          type: "doctor_membership_plan",
          ...(priceId ? { priceId } : {}),
        },
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[UPGRADE TO PRO ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
