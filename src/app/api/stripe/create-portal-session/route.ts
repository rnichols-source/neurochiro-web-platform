import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createServerSupabase } from "@/lib/supabase-server";
import { commitmentForCustomer } from "@/lib/membership-agreement/stripe-link";

export async function POST(req: Request) {
  try {
    const supabase = createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get stripe_customer_id from profiles
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .single();

    if (!profile?.stripe_customer_id) {
      return NextResponse.json({ error: "No billing profile found. Please subscribe first." }, { status: 400 });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    const returnUrl = `${siteUrl}/doctor/billing?billing=refresh`;

    // Monthly members inside their 6-month commitment cannot cancel themselves.
    // With STRIPE_PORTAL_CONFIG_COMMITMENT set (a portal configuration with cancel turned off), they get the
    // normal portal minus the cancel button. Without it, they go straight to the card update screen, where
    // Stripe hides the rest of the portal, and come back here when done.
    const commitment = await commitmentForCustomer(profile.stripe_customer_id);
    if (commitment.inCommitment) {
      const noCancelConfig = (process.env.STRIPE_PORTAL_CONFIG_COMMITMENT || "").trim();
      const session = noCancelConfig.startsWith("bpc_")
        ? await stripe.billingPortal.sessions.create({
            customer: profile.stripe_customer_id,
            configuration: noCancelConfig,
            return_url: returnUrl,
          })
        : await stripe.billingPortal.sessions.create({
            customer: profile.stripe_customer_id,
            return_url: returnUrl,
            flow_data: {
              type: "payment_method_update",
              after_completion: { type: "redirect", redirect: { return_url: returnUrl } },
            },
          });
      return NextResponse.json({ url: session.url, commitmentEndsAt: commitment.endsAt });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: returnUrl,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: unknown) {
    console.error("Stripe Portal Error:", error);
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message || "Internal Server Error" }, { status: 500 });
  }
}
