import "server-only";
import { createAdminClient } from "@/lib/supabase-admin";
import { applyPublicListing } from "@/lib/directory/visibility";

/**
 * Real reach numbers for host-facing pages, read live from the directory.
 * Only publicly listed, non-test doctors count. Returns null on any error so
 * callers hide the stat instead of showing a made-up number.
 */

const NEIGHBORS: Record<string, string[]> = {
  FL: ["GA", "AL"],
  GA: ["FL", "AL", "SC", "TN", "NC"],
  AL: ["FL", "GA", "MS", "TN"],
  SC: ["GA", "NC"],
  NC: ["SC", "VA", "TN", "GA"],
  TX: ["OK", "LA", "NM", "AR"],
  CA: ["NV", "OR", "AZ"],
  AZ: ["CA", "NV", "UT", "NM"],
  NY: ["NJ", "PA", "CT"],
  NJ: ["NY", "PA", "DE"],
  IA: ["IL", "MN", "NE", "MO", "WI"],
};

async function countDoctors(states?: string[]): Promise<number | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = createAdminClient() as any;
    let query = admin.from("doctors").select("id", { count: "exact", head: true }).in("verification_status", ["verified", "pending"]);
    if (states?.length) query = query.in("state", states);
    const { count, error } = await applyPublicListing(query);
    if (error || count == null) return null;
    return count;
  } catch {
    return null;
  }
}

export type NetworkReach = {
  total: number | null;
  state: string | null;
  inState: number | null;
  nearby: number | null;
  nearbyStates: string[];
};

export async function networkReach(stateCode?: string | null): Promise<NetworkReach> {
  const state = (stateCode || "").trim().toUpperCase() || null;
  const nearbyStates = state ? NEIGHBORS[state] || [] : [];
  const [total, inState, nearby] = await Promise.all([
    countDoctors(),
    state ? countDoctors([state]) : Promise.resolve(null),
    nearbyStates.length ? countDoctors(nearbyStates) : Promise.resolve(null),
  ]);
  return { total, state, inState, nearby, nearbyStates };
}

export type SeminarPerformance = {
  views: number;
  registerClicks: number;
  rsvps: number;
  clicksByState: { state: string; clicks: number }[];
};

/** Real numbers for one seminar: page views, tracked Register clicks, reminders, and signed-in click states. */
export async function seminarPerformance(seminarId: string, pageViews: number): Promise<SeminarPerformance> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = createAdminClient() as any;
  const [clicks, rsvps] = await Promise.all([
    db.from("seminar_outbound_clicks").select("profile_id").eq("seminar_id", seminarId).limit(2000),
    db.from("seminar_registrations").select("id", { count: "exact", head: true }).eq("seminar_id", seminarId),
  ]);
  const rows = ((clicks?.data || []) as { profile_id?: string | null }[]);
  const profileIds = [...new Set(rows.map((row) => row.profile_id).filter(Boolean))] as string[];
  const byState = new Map<string, number>();
  if (profileIds.length) {
    const { data } = await db.from("doctors").select("user_id, state").in("user_id", profileIds.slice(0, 500));
    const stateOf = new Map(((data || []) as { user_id: string; state: string | null }[]).map((doctor) => [doctor.user_id, (doctor.state || "").toUpperCase()]));
    for (const row of rows) {
      const state = row.profile_id ? stateOf.get(row.profile_id) : null;
      if (state) byState.set(state, (byState.get(state) || 0) + 1);
    }
  }
  return {
    views: pageViews,
    registerClicks: rows.length,
    rsvps: Number(rsvps?.count || 0),
    clicksByState: [...byState.entries()].map(([state, count]) => ({ state, clicks: count })).sort((a, b) => b.clicks - a.clicks).slice(0, 6),
  };
}

/** Real totals across every published seminar, for host-facing social proof. */
export async function boardTotals(): Promise<{ registerClicks: number | null; publishedEvents: number | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = createAdminClient() as any;
    const [clicks, events] = await Promise.all([
      db.from("seminar_outbound_clicks").select("id", { count: "exact", head: true }),
      db.from("seminars").select("id", { count: "exact", head: true }).eq("status", "published").eq("is_approved", true),
    ]);
    return { registerClicks: clicks?.error ? null : clicks?.count ?? null, publishedEvents: events?.error ? null : events?.count ?? null };
  } catch {
    return { registerClicks: null, publishedEvents: null };
  }
}
