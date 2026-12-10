import type { Metadata } from "next";

// Private preview for ChiroHD. Hardcoded content, not in nav or the sitemap, not indexed.
export const metadata: Metadata = {
  title: "ChiroHD partner page preview | NeuroChiro",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function ChiroHdPreviewLayout({ children }: { children: React.ReactNode }) {
  return <div data-partner-preview="chirohd">{children}</div>;
}
