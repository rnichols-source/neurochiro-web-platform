import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Apply as a NeuroChiro Partner | NeuroChiro",
  description: "Tell us about your brand. NeuroChiro Partner is one package for reaching member doctors. Book a 15-minute partnership call or send this note.",
  alternates: { canonical: "https://www.neurochiro.co/marketplace/apply" },
};

export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
