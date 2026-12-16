import { getDoctorBySlug, incrementDoctorViews, getDoctorSeminars, getDoctorJobs, getCityDoctorCount, getNearbyDoctors, getCitySearchVolume } from "../actions";
import { notFound, permanentRedirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase-admin";
import DoctorProfileClient from "./DoctorProfileClient";
import { usdMemberPriceCopy } from "@/lib/membership-levels";
import { Metadata } from "next";
import SchemaMarkup from "@/components/seo/SchemaMarkup";
import { addressForSchema } from "@/lib/profile-display";
import { coOwnerLine, isPracticeListing, listingDisplayName, listingMeta, parseCoOwners } from "@/lib/listing-display";
import { getApprovedStories } from "@/app/actions/patient-stories";
import { isDemoSlug } from "@/lib/directory/exclude-demo";
import { loadEarnedBadgeIds } from "@/lib/badges/compute";

// Profiles render on request. Do NOT add generateStaticParams here: the doctor
// fetches below use the cookie-bound Supabase client, so a prerendered profile
// fails at runtime with DYNAMIC_SERVER_USAGE (cookies). See directory-profile-render.test.ts.
export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

// 1. DYNAMIC SEO METADATA
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  if (isDemoSlug(resolvedParams.slug)) {
    return { title: "Doctor Profile Not Found | NeuroChiro" };
  }
  const { doctor } = await getDoctorBySlug(resolvedParams.slug);

  if (!doctor) {
    return {
      title: "Doctor Profile Not Found | NeuroChiro",
    };
  }

  const location = `${doctor.city}, ${doctor.state || doctor.country}`;
  const meta = listingMeta(doctor, { location, specialties: doctor.specialties });
  const profileUrl = `https://www.neurochiro.co/directory/${doctor.slug || doctor.id}`;
  const title = meta.title;
  const description = meta.description;
  const imageAlt = meta.imageAlt;

  const ogImage = `https://www.neurochiro.co/api/og/profile?slug=${doctor.slug || doctor.id}&format=landscape`;

  return {
    title,
    description,
    alternates: {
      canonical: profileUrl,
    },
    keywords: doctor.seo_keywords ? doctor.seo_keywords.split(',').map((k: string) => k.trim()) : undefined,
    openGraph: {
      title,
      description,
      type: "profile",
      url: profileUrl,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function DoctorProfilePage({ params }: Props) {
  const resolvedParams = await params;
  if (isDemoSlug(resolvedParams.slug)) notFound();
  const { doctor } = await getDoctorBySlug(resolvedParams.slug);

  if (!doctor || isDemoSlug(doctor.slug)) {
    // Check for slug redirect (old slug → new slug)
    const supabase = createAdminClient();
    const { data: redir } = await (supabase as any)
      .from('slug_redirects')
      .select('new_slug')
      .eq('old_slug', resolvedParams.slug)
      .maybeSingle();
    if (redir?.new_slug) {
      permanentRedirect(`/directory/${redir.new_slug}`);
    }
    notFound();
  }

  const record = doctor as typeof doctor & {
    phone?: string | null;
    hours?: string | null;
    faq?: { question?: string; answer?: string }[] | null;
  };

  // Lifetime counter for the doctor ROI dashboard. Dated views are recorded
  // from the browser so a cached or prefetched render is not a visit.
  await incrementDoctorViews(resolvedParams.slug);

  // Fetch doctor's seminars, jobs, city data, and nearby doctors in parallel
  const [seminars, jobs, cityDoctorCount, nearbyDoctors, citySearchVolume, stories, badgeIds] = await Promise.all([
    doctor.user_id ? getDoctorSeminars(doctor.user_id) : Promise.resolve([]),
    getDoctorJobs(doctor.id),
    getCityDoctorCount(doctor.city || '', doctor.state || ''),
    getNearbyDoctors(doctor.id, doctor.state || '', 4, doctor.latitude, doctor.longitude),
    getCitySearchVolume(doctor.city || '', doctor.state || ''),
    getApprovedStories(doctor.id),
    loadEarnedBadgeIds(doctor),
  ]);

  const profileUrl = `https://www.neurochiro.co/directory/${doctor.slug || doctor.id}`;
  const place = addressForSchema(doctor.address, doctor.city, doctor.state);
  const practiceFacing = isPracticeListing(doctor);
  const owners = parseCoOwners((doctor as { co_owners?: unknown }).co_owners);
  const doctorName = practiceFacing ? listingDisplayName(doctor) : `Dr. ${doctor.first_name} ${doctor.last_name}`.replace(/\s+/g, " ").trim();
  const faqItems = Array.isArray(record.faq)
    ? record.faq.filter((item) => item?.question && item?.answer)
    : [];

  // 2. JSON-LD STRUCTURED DATA (Physician & LocalBusiness)
  const jsonLd: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": practiceFacing ? "MedicalClinic" : "Physician",
    "name": doctorName,
    "url": profileUrl,
    "image": practiceFacing ? "https://www.neurochiro.co/logo.png" : (doctor.photo_url || "https://www.neurochiro.co/logo.png"),
    "description": practiceFacing ? (doctor.bio || coOwnerLine(doctor)) : doctor.bio,
    "medicalSpecialty": doctor.specialties || ["Chiropractic"],
    "address": {
      "@type": "PostalAddress",
      "streetAddress": place.streetAddress,
      "addressLocality": place.locality || doctor.city,
      "addressRegion": place.region || doctor.state,
      "postalCode": place.postalCode,
      "addressCountry": doctor.country || "US"
    },
    "memberOf": {
      "@type": "Organization",
      "name": "NeuroChiro"
    },
    "provider": practiceFacing ? undefined : {
      "@type": "LocalBusiness",
      "name": doctor.clinic_name,
      "url": doctor.website_url
    },
    ...(practiceFacing ? {
      employee: owners.map((owner) => ({
        "@type": "Physician",
        name: owner.name,
        description: owner.bio || undefined,
        image: owner.photo_url || undefined,
        jobTitle: owner.credentials || owner.role || undefined,
      })),
    } : {}),
  };
  if (!jsonLd.provider) delete jsonLd.provider;

  if (record.phone) jsonLd.telephone = record.phone;
  if (record.hours) jsonLd.openingHours = record.hours;
  if (doctor.latitude != null && doctor.longitude != null) {
    jsonLd.geo = {
      "@type": "GeoCoordinates",
      latitude: doctor.latitude,
      longitude: doctor.longitude,
    };
  }

  const faqLd = faqItems.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  } : null;

  return (
    <>
      <SchemaMarkup data={jsonLd} />
      {faqLd && <SchemaMarkup data={faqLd} />}
      <DoctorProfileClient doctor={doctor} slug={resolvedParams.slug} seminars={seminars} jobs={jobs} cityDoctorCount={cityDoctorCount} nearbyDoctors={nearbyDoctors} citySearchVolume={citySearchVolume} stories={stories} badgeIds={badgeIds} memberPriceLabel={usdMemberPriceCopy().monthlySlash} />
    </>
  );
}
