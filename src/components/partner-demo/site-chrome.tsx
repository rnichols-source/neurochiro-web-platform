import { Suspense } from "react";
import Navbar from "@/components/layout/Navbar";
import { ShopifyCartProvider } from "@/components/store/ShopifyCartProvider";
import { CartDrawer } from "@/components/store/CartDrawer";
import { doctorJoinCtaLabel, doctorJoinMenuLabel } from "@/lib/applications/flag";
import { isShopifyConfigured } from "@/lib/shopify";

// Same chrome as the public site layout, so demo pages look like the live site.
// No ActivityTracker here: demo views are not recorded.
export default function DemoSiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <ShopifyCartProvider configured={isShopifyConfigured()}>
      <Navbar joinCtaLabel={doctorJoinCtaLabel()} joinMenuLabel={doctorJoinMenuLabel()} />
      <div className="min-h-dvh">{children}</div>
      <Suspense fallback={null}>
        <CartDrawer />
      </Suspense>
    </ShopifyCartProvider>
  );
}
