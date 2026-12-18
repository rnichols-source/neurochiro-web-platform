import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, MapPin, Quote, PlayCircle } from "lucide-react";
import Footer from "@/components/landing/Footer";
import SchemaMarkup from "@/components/seo/SchemaMarkup";
import {
  getSpotlightArticle,
  spotlightArticleDate,
  spotlightArticleUrl,
  spotlightArticles,
  spotlightFindPath,
  subjectForArticle,
  youTubeId,
} from "@/lib/spotlight-articles";

interface Props {
  params: Promise<{ slug: string }>;
}

// The interview list is fixed, so build every page ahead of time.
export const dynamicParams = false;

export function generateStaticParams() {
  return spotlightArticles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getSpotlightArticle(slug);
  if (!article) return { title: "Interview Not Found | NeuroChiro" };

  const subject = subjectForArticle(article);
  const url = spotlightArticleUrl(article.slug);
  const images = subject.image ? [subject.image] : undefined;

  return {
    title: `${article.title} | NeuroChiro Spotlight`,
    description: article.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.description,
      url,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: article.title,
      description: article.description,
      ...(images ? { images } : {}),
    },
  };
}

export default async function SpotlightArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getSpotlightArticle(slug);
  if (!article) notFound();

  const subject = subjectForArticle(article);
  const url = spotlightArticleUrl(article.slug);
  const published = spotlightArticleDate(article);
  const profilePath = `/directory/${subject.doctorSlug}`;
  const profileUrl = `https://www.neurochiro.co${profilePath}`;
  const cityPath = spotlightFindPath(article);
  const profileLinks = [
    {
      href: profilePath,
      label: article.profileLabel ?? `View ${subject.doctorName}\u2019s profile`,
    },
    ...(article.alsoProfiles ?? []).map((profile) => ({
      href: `/directory/${profile.slug}`,
      label: profile.label,
    })),
  ];
  const aboutPeople = [
    { "@type": "Person", name: subject.doctorName, url: profileUrl },
    ...(article.alsoProfiles ?? []).map((profile) => ({
      "@type": "Person",
      name: profile.name,
      url: `https://www.neurochiro.co/directory/${profile.slug}`,
    })),
  ];
  const videoUrl = subject.videoUrl;
  const videoId = videoUrl ? youTubeId(videoUrl) : "";
  const epLabel =
    subject.episodeNumber != null
      ? `EP ${String(subject.episodeNumber).padStart(2, "0")}`
      : null;
  const showVideo = Boolean(videoUrl && videoId && subject.publishedAt);
  const others = spotlightArticles.filter((a) => a.slug !== article.slug);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    ...(subject.image ? { image: subject.image } : {}),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: published,
    dateModified: published,
    author: { "@type": "Organization", name: "NeuroChiro", url: "https://www.neurochiro.co" },
    publisher: {
      "@type": "Organization",
      name: "NeuroChiro",
      logo: { "@type": "ImageObject", url: "https://www.neurochiro.co/logo.png" },
    },
    about: aboutPeople.length === 1 ? aboutPeople[0] : aboutPeople,
  };

  const videoJsonLd = showVideo
    ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: `NeuroChiro Spotlight ${epLabel}: ${subject.doctorName}`,
        description: article.description,
        thumbnailUrl: subject.image ? [subject.image] : [],
        uploadDate: subject.publishedAt,
        ...(subject.duration ? { duration: subject.duration } : {}),
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        contentUrl: `https://www.youtube.com/watch?v=${videoId}`,
        publisher: { "@type": "Organization", name: "NeuroChiro", url: "https://www.neurochiro.co" },
      }
    : null;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.neurochiro.co" },
      { "@type": "ListItem", position: 2, name: "Spotlight", item: "https://www.neurochiro.co/spotlight" },
      { "@type": "ListItem", position: 3, name: subject.doctorName, item: url },
    ],
  };

  return (
    <>
      <SchemaMarkup data={articleJsonLd} />
      {videoJsonLd ? <SchemaMarkup data={videoJsonLd} /> : null}
      <SchemaMarkup data={breadcrumbJsonLd} />
      <div className="min-h-dvh bg-white">
        <header className="bg-neuro-cream pt-32 pb-12 px-6 border-b border-gray-100">
          <div className="max-w-4xl mx-auto space-y-6">
            <Link
              href="/spotlight"
              className="inline-flex items-center gap-2 text-xs font-black text-gray-400 uppercase tracking-[0.2em] hover:text-neuro-orange transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> All Spotlight interviews
            </Link>
            <div className="space-y-4">
              <span className="inline-block px-3 py-1 bg-neuro-orange/10 text-neuro-orange text-[10px] font-black uppercase tracking-widest rounded-md">
                NeuroChiro Spotlight{epLabel ? ` ${epLabel}` : ""}
              </span>
              <h1 className="text-3xl md:text-5xl font-heading font-black text-neuro-navy leading-tight">
                {article.title}
              </h1>
              <p className="text-sm font-bold text-gray-400 flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {subject.clinicName} &middot; {subject.city}, {subject.state}
              </p>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-6 py-12 space-y-14">
          {showVideo && videoUrl ? (
            <div className="rounded-2xl overflow-hidden shadow-xl bg-black aspect-video">
              <iframe
                src={videoUrl}
                className="w-full h-full"
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={`NeuroChiro Spotlight ${epLabel} with ${subject.doctorName}`}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-100 bg-neuro-cream p-8 md:p-10 text-center space-y-4">
              <p className="text-gray-600 text-lg leading-relaxed">
                The video for this interview is not published yet. Read the conversation below, or browse the other episodes.
              </p>
              <Link
                href="/spotlight"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-neuro-orange text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-neuro-navy transition-all"
              >
                Spotlight episodes <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-neuro-navy">About this interview</h2>
            {article.intro.map((paragraph) => (
              <p key={paragraph} className="text-gray-600 text-lg leading-relaxed">
                {paragraph}
              </p>
            ))}
            <h3 className="text-lg font-bold text-neuro-navy pt-2">{epLabel ? "In this episode" : "In this interview"}</h3>
            <ul className="list-disc pl-6 space-y-1 text-gray-600 text-lg">
              {article.covers.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-neuro-navy">Key takeaways in {subject.doctorName}&rsquo;s words</h2>
            <p className="text-sm text-gray-400">
              Short quotes taken word for word from the interview.
            </p>
            <div className="space-y-6">
              {article.takeaways.map((takeaway) => (
                <figure key={takeaway.quote} className="border-l-4 border-neuro-orange pl-5 space-y-2">
                  <p className="font-bold text-neuro-navy">{takeaway.heading}</p>
                  <blockquote className="text-gray-600 text-lg italic leading-relaxed flex gap-2">
                    <Quote className="w-4 h-4 text-neuro-orange shrink-0 mt-1" aria-hidden="true" />
                    <span>&ldquo;{takeaway.quote}&rdquo;</span>
                  </blockquote>
                  <figcaption className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    {subject.doctorName}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-neuro-navy">About {subject.doctorName}</h2>
            {article.about.map((paragraph) => (
              <p key={paragraph} className="text-gray-600 text-lg leading-relaxed">
                {paragraph}
              </p>
            ))}
            <div className="flex flex-col sm:flex-row flex-wrap gap-4 pt-2">
              {profileLinks.map((profile) => (
                <Link
                  key={profile.href}
                  href={profile.href}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-neuro-orange text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-neuro-navy transition-all"
                >
                  {profile.label} <ArrowRight className="w-4 h-4" />
                </Link>
              ))}
              <Link
                href={cityPath}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-neuro-navy text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-neuro-orange transition-all"
              >
                Chiropractors in {article.cityLabel} <MapPin className="w-4 h-4" />
              </Link>
            </div>
          </section>

          <section className="bg-neuro-cream rounded-2xl p-8 md:p-10 text-center space-y-4">
            <h2 className="text-2xl md:text-3xl font-heading font-black text-neuro-navy">
              Looking for a nervous system chiropractor near you?
            </h2>
            <p className="text-gray-500 font-medium max-w-xl mx-auto">
              Search the NeuroChiro directory, read each doctor&rsquo;s profile, and watch their interview so you know who you are meeting before you book.
            </p>
            <Link
              href="/directory"
              className="inline-flex items-center gap-3 px-10 py-5 bg-neuro-orange text-white font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-neuro-navy transition-all"
            >
              Find a doctor on NeuroChiro <MapPin className="w-4 h-4" />
            </Link>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-neuro-navy">More Spotlight interviews</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {others.map((other) => {
                const otherSubject = subjectForArticle(other);
                return (
                  <li key={other.slug}>
                    <Link
                      href={`/spotlight/${other.slug}`}
                      className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl hover:bg-white hover:shadow-lg transition-all"
                    >
                      <PlayCircle className="w-5 h-5 text-neuro-orange shrink-0" aria-hidden="true" />
                      <span className="font-bold text-neuro-navy text-sm">
                        {otherSubject.doctorName}, {otherSubject.city}, {otherSubject.state}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-gray-400 pt-4">
              This interview is for education only and is not medical advice. Every patient is different, so talk with a licensed provider about your own health.
            </p>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
