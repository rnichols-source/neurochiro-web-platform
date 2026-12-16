import { Suspense } from "react";
import DoctorPricing from "./DoctorPricingClient";
import { membershipCallUrl, upgradeCheckoutReady } from "@/lib/membership-levels";
import { prospectStripeLinks } from "@/lib/pricing";

// Regenerates through the day so a price change in config shows up without a special deploy.
export const revalidate = 3600;

export const metadata = {
  title: "Doctor membership | NeuroChiro",
  description: "Member is $99 a month, Growth is $249, and Done For You is $499. Dr. Ray promotes each doctor on neurochiro.co. Member is where every new doctor starts.",
};

export default function DoctorPricingPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm font-bold text-neuro-navy">Loading memberships</div>}>
      <DoctorPricing checkoutReady={upgradeCheckoutReady()} callUrl={membershipCallUrl()} memberFallback={prospectStripeLinks()} />
    </Suspense>
  );
}
