import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createServerSupabase } from "@/lib/supabase-server";
import { activeUsdDoctorPlan } from "@/lib/pricing";
import { memberPriceId } from "@/lib/membership-levels";
import { z } from "zod";
import { checkoutConsentParams } from "@/lib/membership-agreement/checkout-consent";
import { AGREEMENT_VERSION } from "@/lib/membership-agreement/text";

const checkoutSchema = z.object({
  billing: z.enum(["monthly", "annual"]).default("monthly"),
  tier: z.string().default("pro"),
});

export async function POST(req: Request) {
  try {
    // Authenticate the user
    const supabase = createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const result = checkoutSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { billing, tier } = result.data;
    const doctorPlan = activeUsdDoctorPlan();
    const plans: Record<string, { monthly: number; annual: number; name: string }> = {
      pro: { monthly: doctorPlan.monthlyCents, annual: doctorPlan.annualCents, name: "NeuroChiro Pro" },
    };
    const plan = plans[tier];
    if (!plan) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    const userId = user.id;
    const isAnnual = billing === "annual";
    const memberPrice = memberPriceId(isAnnual ? "annual" : "monthly");
    const interval: "month" | "year" = isAnnual ? "year" : "month";
    const lineItem = memberPrice
      ? { price: memberPrice, quantity: 1 }
      : {
          price_data: {
            currency: "usd" as const,
            product_data: { name: plan.name },
            unit_amount: isAnnual ? plan.annual : plan.monthly,
            recurring: { interval },
          },
          quantity: 1,
        };

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      // Links the membership agreement at payment. The member signs it from their welcome email after paying.
      ...checkoutConsentParams(isAnnual ? "annual" : "monthly"),
      subscription_data: {
        metadata: { userId, tier, plan: "member", type: "doctor_membership_plan", ...(memberPrice ? { priceId: memberPrice } : {}) },
      },
      line_items: [lineItem],
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co'}/doctor/dashboard?upgraded=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co'}/doctor/billing?canceled=true`,
      metadata: {
        userId,
        tier,
        plan: "member",
        type: "doctor_membership_plan",
        ...(memberPrice ? { priceId: memberPrice } : {}),
        agreement_terms_version: AGREEMENT_VERSION,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe Checkout Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
