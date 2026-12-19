import type { Metadata } from "next";
import { Suspense } from "react";
import DoctorPricing from "./DoctorPricingClient";
import { membershipCallUrl, upgradeCheckoutReady } from "@/lib/membership-levels";
import { DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN } from "@/lib/og-image";
import { activeUsdDoctorPlan, prospectStripeLinks } from "@/lib/pricing";

// Regenerates through the day so a price change in config shows up without a special deploy.
export const revalidate = 3600;

export function generateMetadata(): Metadata {
  const doctorPlan = activeUsdDoctorPlan();
  const title = "Doctor membership | NeuroChiro";
  const description = `Member is ${doctorPlan.perMonth}, Growth is $249, and Done For You is $499. Dr. Ray promotes each doctor on neurochiro.co. Member is where every new doctor starts.`;
  const url = `${SITE_ORIGIN}/pricing/doctors`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "NeuroChiro",
      images: [DEFAULT_OG_IMAGE],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [DEFAULT_OG_IMAGE_PATH],
    },
  };
}

export default function DoctorPricingPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm font-bold text-neuro-navy">Loading memberships</div>}>
      <DoctorPricing checkoutReady={upgradeCheckoutReady()} callUrl={membershipCallUrl()} memberFallback={prospectStripeLinks()} />
    </Suspense>
  );
}
