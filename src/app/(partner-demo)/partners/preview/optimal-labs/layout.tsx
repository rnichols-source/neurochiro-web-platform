import type { Metadata } from "next";

// Private preview for Optimal Laboratories. Hardcoded content, not in nav or the sitemap, not indexed.
export const metadata: Metadata = {
  title: "Optimal Laboratories partner page preview | NeuroChiro",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function OptimalLabsPreviewLayout({ children }: { children: React.ReactNode }) {
  return <div data-partner-preview="optimal-labs">{children}</div>;
}
