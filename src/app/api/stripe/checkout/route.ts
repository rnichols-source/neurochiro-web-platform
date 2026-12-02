import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { agreementPagePath } from "@/lib/membership-agreement/links";

/**
 * Doctor Pro checkout. New members now sign the membership agreement before paying, so this
 * returns the signing page instead of opening Stripe directly. The signing page opens checkout.
 */
export async function POST(req: Request) {
  try {
    const supabase = createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json().catch(() => ({}));
    const billing = (body as { billing?: string }).billing === "annual" ? "annual" : "monthly";
    return NextResponse.json({ url: agreementPagePath(billing, "checkout") });
  } catch (error) {
    console.error("Stripe Checkout Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
