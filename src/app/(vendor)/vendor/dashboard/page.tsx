import { getVendorDashboardData } from "./actions";
import { loadVendorSynapse } from "./synapse-actions";
import DashboardClient from "./dashboard-client";
import InfoRequestsPanel from "./info-requests-panel";
import { loadVendorInfoRequests } from "@/app/(public)/marketplace/[slug]/info-request-actions";

export const dynamic = 'force-dynamic'

export default async function VendorDashboardPage() {
  const [data, synapse, infoRequests] = await Promise.all([getVendorDashboardData(), loadVendorSynapse(), loadVendorInfoRequests()]);
  return <DashboardClient data={data} synapse={synapse} infoRequests={<InfoRequestsPanel data={infoRequests} />} />;
}
