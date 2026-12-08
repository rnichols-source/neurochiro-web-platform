import { NextRequest, NextResponse } from "next/server";
import { visitorCountryFromHeaders } from "@/lib/applications/visitor-country";

export const dynamic = "force-dynamic";

/** Country the visitor is in, from the Vercel geo header (any ISO code), or null when unknown. */
export function GET(request: NextRequest) {
  const country = visitorCountryFromHeaders(request.headers, process.env.NODE_ENV === "production");
  return NextResponse.json(
    { country },
    { headers: { "Cache-Control": "private, no-store", Vary: "x-vercel-ip-country" } },
  );
}
