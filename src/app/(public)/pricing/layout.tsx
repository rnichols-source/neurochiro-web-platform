import type { Metadata } from "next";
import { STUDENT_CONFIG } from "@/config/students";
import { DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN } from "@/lib/og-image";
import { activeUsdDoctorPlan } from "@/lib/pricing";
import PricingShell from "./PricingShell";

export const revalidate = 3600;

const TITLE = "Pricing | NeuroChiro";
const OG_TITLE = "NeuroChiro Pricing for Doctors, Students, and Patients";

export function generateMetadata(): Metadata {
  const doctorPlan = activeUsdDoctorPlan();
  const studentMonthly = STUDENT_CONFIG.membership.monthly.usd;
  const description = `Doctor membership starts at ${doctorPlan.perMonthLong}. Students pay $${studentMonthly} a month. Patients can search the directory for free.`;
  const url = `${SITE_ORIGIN}/pricing`;

  return {
    title: TITLE,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: OG_TITLE,
      description,
      url,
      siteName: "NeuroChiro",
      images: [DEFAULT_OG_IMAGE],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: OG_TITLE,
      description,
      images: [DEFAULT_OG_IMAGE_PATH],
    },
  };
}

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PricingShell>{children}</PricingShell>;
}
