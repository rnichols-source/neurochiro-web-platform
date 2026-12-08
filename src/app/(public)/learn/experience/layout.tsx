import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "The Clinic Experience | NeuroChiro Learn",
  description: "What patients can expect at a first visit with a nervous system chiropractor, from the consultation through a care plan.",
  alternates: {
    canonical: "https://www.neurochiro.co/learn/experience",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
