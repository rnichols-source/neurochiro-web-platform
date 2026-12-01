import "server-only";
import { createAdminClient } from "@/lib/supabase-admin";
import { deriveMembership } from "@/lib/portal/membership";
import { etMonthBounds } from "./host-pricing";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- loose client for tables not in the generated types
type Db = { from: (table: string) => any };

function db(): Db {
  return createAdminClient() as unknown as Db;
}

/** Pro (or Neuros / founding) doctor member, read from doctors via the service role. */
export async function isProHost(userId: string): Promise<boolean> {
  if (!userId) return false;
  const { data } = await db()
    .from("doctors")
    .select("membership_tier, is_founding_member, neuros_tier, created_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return false;
  const membership = deriveMembership({
    membershipTier: data.membership_tier,
    isFoundingMember: data.is_founding_member,
    neurosTier: data.neuros_tier,
    createdAt: data.created_at,
    hasStripeCustomer: false,
    stripeStatus: null,
  });
  return membership.tier === "pro" || membership.tier === "neuros";
}

/** Full Launch packages sold or set up this calendar month (ET), across the whole site. */
export async function fullLaunchSoldThisMonth(now: number = Date.now()): Promise<number> {
  const { start, end } = etMonthBounds(now);
  const { count, error } = await db()
    .from("host_packages")
    .select("id", { count: "exact", head: true })
    .eq("package_id", "full_launch")
    .neq("status", "refunded")
    .neq("status", "cancelled")
    .gte("created_at", start)
    .lt("created_at", end);
  if (error) {
    console.error("[seminars] full launch count", error.message);
    return 0;
  }
  return count || 0;
}
