import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { asLooseDb, asRow } from '@/lib/synapse/loose-db'
import { cleanHttpUrl } from '@/lib/partners/member-flow'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params
  const db = asLooseDb(createAdminClient())
  const result = await db
    .from('vendors')
    .select('id, slug, website_url, is_active, website_clicks')
    .eq('slug', slug)
    .maybeSingle()
  const vendor = asRow<{ id: string; slug: string | null; website_url: string | null; is_active: boolean | null; website_clicks: number | null }>(result.data)
  const fallback = new URL('/marketplace', request.url)
  if (!vendor || vendor.is_active === false) return NextResponse.redirect(fallback, 302)
  const target = cleanHttpUrl(vendor.website_url)
  await db.from('vendors').update({ website_clicks: (vendor.website_clicks || 0) + 1 }).eq('id', vendor.id)
  if (!target) return NextResponse.redirect(new URL(`/marketplace/${vendor.slug}`, request.url), 302)
  return NextResponse.redirect(target, 302)
}
