import type { Metadata } from "next";

// Sales demo for partner calls. Example data only. Not in nav or the sitemap.
export const metadata: Metadata = {
  title: "Partner walkthrough (example) | NeuroChiro",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function PartnerDemoLayout({ children }: { children: React.ReactNode }) {
  return <div data-partner-demo="true">{children}</div>;
}
