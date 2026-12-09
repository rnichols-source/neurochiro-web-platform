import { notFound } from "next/navigation";
import PartnerPortal from "@/components/partner-demo/partner-portal";
import { PORTAL_SECTIONS, type PortalSectionKey } from "@/lib/partner-demo/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return PORTAL_SECTIONS.filter((s) => s.key !== "home").map((s) => ({ section: s.key }));
}

export default async function PartnerPortalSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const found = PORTAL_SECTIONS.find((s) => s.key === section && s.key !== "home");
  if (!found) notFound();
  return <PartnerPortal section={found.key as PortalSectionKey} />;
}
