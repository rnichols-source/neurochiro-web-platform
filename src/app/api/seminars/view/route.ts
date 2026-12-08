import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getSeminarBySlug } from "@/lib/seminars/queries";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;

/**
 * Counts one page view for a seminar's host report. The page sends this once
 * per browser session (see ViewBeacon), so refreshes and bots without JS do not count.
 */
export async function POST(request: Request) {
  // Only production traffic counts. Preview deploys share the prod database.
  if (process.env.VERCEL_ENV !== "production") return NextResponse.json({ ok: true, counted: false });
  const ua = request.headers.get("user-agent") || "";
  if (BOT.test(ua)) return NextResponse.json({ ok: true, counted: false });
  let slug = "";
  try {
    const body = (await request.json()) as { slug?: unknown };
    slug = typeof body.slug === "string" ? body.slug.slice(0, 160) : "";
  } catch {
    slug = "";
  }
  if (!slug) return NextResponse.json({ ok: false }, { status: 400 });
  const seminar = await getSeminarBySlug(slug);
  if (!seminar) return NextResponse.json({ ok: false }, { status: 404 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = createAdminClient() as any;
  const { data } = await db.from("seminars").select("page_views").eq("id", seminar.id).maybeSingle();
  await db.from("seminars").update({ page_views: Number(data?.page_views || 0) + 1 }).eq("id", seminar.id);
  return NextResponse.json({ ok: true, counted: true });
}
