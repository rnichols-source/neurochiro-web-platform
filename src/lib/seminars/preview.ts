/**
 * Preview-only pages (fixture events, sample host dashboards) render only on
 * Vercel preview deployments and local dev. Production returns 404.
 */
export function previewPagesEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV !== "production";
}
