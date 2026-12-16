import type { Metadata } from "next";
import { DOCTOR_MEMBERSHIP_PRICES, formatPlanMoney } from "@/lib/membership-levels";

// The page body already regenerates every 5 minutes. Match that so the
// title and description pick up the Dec 1 price with the rest of /pro.
export const revalidate = 300;

export function generateMetadata(): Metadata {
  const monthly = `${formatPlanMoney(DOCTOR_MEMBERSHIP_PRICES.member.monthly)}/month`;
  return {
  title: "NeuroChiro membership: Get found by the patients already looking for you",
  description:
    `Member, Growth, and Done For You. Dr. Ray promotes each doctor. Member is ${monthly} with a 6-month commitment.`,
  openGraph: {
    title: "NeuroChiro membership: Get found by the patients already looking for you",
    description:
      `Three memberships. Dr. Ray promotes each doctor. Member is ${monthly} with a 6-month commitment.`,
    url: "https://www.neurochiro.co/pro",
    siteName: "NeuroChiro",
    images: [
      {
        url: "https://www.neurochiro.co/og-pro.png",
        width: 1200,
        height: 630,
        alt: `NeuroChiro membership, Member ${monthly}, 6-month commitment`,
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NeuroChiro membership: Get found by the patients already looking for you",
    description: `Member, Growth, and Done For You. Member is ${monthly}.`,
    images: ["https://www.neurochiro.co/og-pro.png"],
  },
  alternates: {
    canonical: "https://www.neurochiro.co/pro",
  },
  };
}

export default function ProLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
