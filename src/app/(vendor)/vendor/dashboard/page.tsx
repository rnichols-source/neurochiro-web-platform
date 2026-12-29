import { getVendorDashboardData } from "./actions";
import PartnerHome from "./partner-home";
import InfoRequestsPanel from "./info-requests-panel";
import { loadVendorInfoRequests } from "@/app/(public)/marketplace/[slug]/info-request-actions";
import { loadVendorHome } from "@/lib/partners/member-flow-data";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = 'force-dynamic'

export default async function VendorDashboardPage() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  const [data, infoRequests, home] = await Promise.all([
    getVendorDashboardData(),
    loadVendorInfoRequests(),
    user ? loadVendorHome(user.id) : Promise.resolve(null),
  ])

  if (!data || !home) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-neuro-cream p-6 text-center">
        <p className="text-sm text-neuro-navy">Sign in with the partner account to open this portal.</p>
      </div>
    )
  }

  return (
    <PartnerHome
      data={{
        name: home.vendor.name,
        slug: home.vendor.slug,
        website: home.vendor.website_url || '',
        shortDescription: home.vendor.short_description || '',
        fullDescription: home.vendor.full_description || '',
        plan: home.vendor.partner_plan,
        planStatus: home.vendor.partner_plan_status,
        views: home.vendor.profile_views || 0,
        clicks: home.vendor.website_clicks || 0,
        requests: home.requestCount,
        perkTitle: home.perk?.title || '',
        perkDescription: home.perk?.description || '',
        perkCode: home.perk?.code || '',
        perkId: home.perk?.id || null,
        events: home.events,
        deliverables: home.deliverables,
      }}
      infoRequests={<InfoRequestsPanel data={infoRequests} />}
    />
  )
}
