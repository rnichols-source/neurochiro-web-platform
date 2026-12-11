import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getSeminarBySlug } from "@/lib/seminars/queries";
import { SeminarEventBody } from "@/components/seminars/SeminarEventBody";
import { isUuid } from "@/lib/seminars/slug";
import { formatDateRange, formatSeminarLocation, seminarMetaTitle } from "@/lib/seminars/format";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const seminar = await getSeminarBySlug(slug);
  if (!seminar) return { title: "Seminar | NeuroChiro" };
  const when = formatDateRange(seminar.startDate, seminar.endDate, seminar.timeZone, seminar.dates);
  const place = formatSeminarLocation(seminar);
  const title = seminarMetaTitle(seminar.title, place, when);
  const description = (seminar.tagline || seminar.description || `${seminar.title} on NeuroChiro.`).replace(/\s+/g, " ").slice(0, 155);
  const image = `https://www.neurochiro.co/api/og/seminar/${seminar.slug}`;
  return {
    title,
    description,
    alternates: { canonical: `https://www.neurochiro.co/seminars/${seminar.slug}` },
    openGraph: { title, description, url: `https://www.neurochiro.co/seminars/${seminar.slug}`, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SeminarLanding({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const query = await searchParams;
  const seminar = await getSeminarBySlug(slug);
  if (!seminar) notFound();
  if (isUuid(slug)) permanentRedirect(`/seminars/${seminar.slug}`);

  return <SeminarEventBody seminar={seminar} canceled={Boolean(query.canceled)} />;
}
