import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "What Is Nervous System Chiropractic? | NeuroChiro Learn",
  description: "An introduction to nervous system chiropractic: how the brain, spinal cord, and body communicate, and what care focuses on.",
  alternates: {
    canonical: "https://www.neurochiro.co/learn/foundations",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
