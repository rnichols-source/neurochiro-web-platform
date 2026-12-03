import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Why Repetition Matters | NeuroChiro Learn",
  description: "Why consistent care matters for the nervous system, and how repetition helps the body adapt over time.",
  alternates: {
    canonical: "https://www.neurochiro.co/learn/repetition",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
