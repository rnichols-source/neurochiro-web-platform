import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Common Questions | NeuroChiro Learn",
  description: "Answers to common questions about nervous system chiropractic care, visits, and what to expect.",
  alternates: {
    canonical: "https://www.neurochiro.co/learn/faq",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
