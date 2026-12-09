import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, CheckCircle2, ExternalLink, FileText, Globe, Lock, MapPin, Package, PlayCircle, ShieldCheck, Star, Video } from "lucide-react";
import Footer from "@/components/landing/Footer";
import PartnerDisclosure from "@/components/synapse/PartnerDisclosure";
import VendorPageClient from "@/app/(public)/marketplace/[slug]/vendor-page-client";
import DemoSiteChrome from "@/components/partner-demo/site-chrome";
import DemoBar, { ExampleBadge, PartnerSideLink } from "@/components/partner-demo/demo-bar";
import { DemoContact } from "@/components/partner-demo/interactive";
import { DEMO_TIERS, demoHref, tierByKey } from "@/lib/partner-demo/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return DEMO_TIERS.filter((t) => t.pages.includes("partner-page")).map((t) => ({ tier: t.key }));
}

export default async function DemoPartnerPage({ params }: { params: Promise<{ tier: string }> }) {
  const { tier: key } = await params;
  const tier = tierByKey(key);
  if (!tier) notFound();
  const p = tier.partner;
  const isPartner = tier.key !== "ally";
  const showArticle = tier.key === "founding" || tier.key === "exclusive";

  return (
    <DemoSiteChrome>
      <div className="min-h-dvh bg-neuro-cream" data-demo-page="partner-page">
        <section className="relative overflow-hidden bg-neuro-navy px-6 pb-14 pt-28 text-white">
          <div className="absolute inset-0 opacity-5">
            <div className="absolute left-20 top-10 h-60 w-60 rounded-full bg-neuro-orange blur-3xl" />
            <div className="absolute bottom-10 right-20 h-40 w-40 rounded-full bg-blue-500 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-4xl">
            <div className="mb-6 flex items-center gap-3">
              <Link href={demoHref(tier.key, "discounts")} className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white">
                <ArrowLeft className="h-3 w-3" /> Marketplace
              </Link>
              <ExampleBadge />
            </div>
            <div className="mb-4 mt-4 flex items-start gap-6">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl font-black text-neuro-orange shadow-lg">{p.initials}</div>
              <div className="flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neuro-orange">{p.category}</span>
                  {isPartner ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-neuro-orange/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-neuro-orange">
                      <Star className="h-3 w-3" /> NeuroChiro Partner
                    </span>
                  ) : null}
                  {tier.doctorTested ? (
                    <span data-demo-badge="doctor-tested" className="inline-flex items-center gap-1 rounded-full bg-green-500/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-green-300">
                      <ShieldCheck className="h-3 w-3" /> Doctor-Tested
                    </span>
                  ) : null}
                  {tier.laneLocked ? (
                    <span data-demo-badge="lane" className="inline-flex items-center gap-1 rounded-full bg-yellow-500/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-yellow-300">
                      <Lock className="h-3 w-3" /> Only {p.lane?.toLowerCase()} partner
                    </span>
                  ) : null}
                </div>
                <h1 className="font-heading text-3xl font-black text-white md:text-4xl">{p.name}</h1>
                <p className="mt-2 text-lg text-gray-300">{p.shortDescription}</p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5 text-sm text-gray-400"><MapPin className="h-3.5 w-3.5 text-neuro-orange" /> {p.location}</span>
                  <span className="flex items-center gap-1.5 text-sm text-gray-400"><Award className="h-3.5 w-3.5 text-neuro-orange" /> Est. {p.founded}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-6 py-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-2xl border border-gray-100 bg-white p-6">
                <h2 className="text-lg font-black text-neuro-navy">Member perk</h2>
                <p className="mt-2 font-bold text-neuro-navy">{p.perkTitle}</p>
                <p className="mt-1 text-gray-600">Members unlock this perk in the portal.</p>
                <Link href={demoHref(tier.key, "portal")} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-neuro-orange">Open Member Discounts</Link>
                <div className="mt-3"><PartnerDisclosure kind={tier.disclosure} /></div>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <h2 className="mb-4 text-lg font-black text-neuro-navy">About {p.name}</h2>
                <p className="whitespace-pre-line leading-relaxed text-gray-600">{p.about}</p>
              </div>

              {tier.doctorTested ? (
                <div id="doctor-tested" className="rounded-2xl border border-green-100 bg-white p-6 md:p-8" data-demo-section="doctor-tested">
                  <div className="mb-2 flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-green-600" />
                    <h2 className="text-lg font-black text-neuro-navy">Doctor-Tested</h2>
                  </div>
                  <p className="text-sm text-gray-600">{p.trial.doctors} member doctors used {p.name} in their offices for {p.trial.weeks} weeks before this page went live. Here is what they said.</p>
                  <div className="mt-4 space-y-3">
                    {p.trial.quotes.map((q) => (
                      <blockquote key={q.doctor} className="rounded-xl border border-green-100 bg-green-50/50 p-4">
                        <p className="text-sm text-gray-700">&ldquo;{q.text}&rdquo;</p>
                        <p className="mt-2 text-xs font-bold text-neuro-navy">{q.doctor}, {q.city}</p>
                      </blockquote>
                    ))}
                  </div>
                  <div className="mt-3"><PartnerDisclosure kind="proof-panel" /></div>
                </div>
              ) : null}

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <div className="mb-5 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <h2 className="text-lg font-black text-neuro-navy">Why {p.name}?</h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {p.highlights.map((h) => (
                    <div key={h} className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50/50 p-4">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      <span className="text-sm text-gray-700">{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <div className="mb-6 flex items-center gap-2">
                  <Package className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">Featured Products</h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {p.products.map((product) => (
                    <div key={product.name} className="overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                      <div className="flex aspect-video items-center justify-center bg-white text-3xl font-black text-neuro-navy/15">{p.initials}</div>
                      <div className="p-4">
                        <h3 className="text-sm font-bold text-neuro-navy">{product.name}</h3>
                        <p className="mt-1 text-xs text-gray-500">{product.description}</p>
                        <p className="mt-3 text-sm font-black text-neuro-orange">{product.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {tier.sessions > 0 ? (
                <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8" data-demo-section="sessions">
                  <div className="mb-4 flex items-center gap-2">
                    <Video className="h-5 w-5 text-neuro-orange" />
                    <h2 className="text-lg font-black text-neuro-navy">Teaching sessions for member doctors</h2>
                  </div>
                  <p className="text-sm text-gray-600">{tier.sessions} live sessions a year. Members register and watch replays in the NeuroChiro portal.</p>
                  <Link href={demoHref(tier.key, "session")} className="mt-4 flex items-center gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 hover:border-neuro-orange/40">
                    <PlayCircle className="h-10 w-10 shrink-0 text-neuro-orange" />
                    <div>
                      <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">Next session</p>
                      <p className="font-bold text-neuro-navy">{p.session.title}</p>
                      <p className="text-xs text-gray-500">{p.session.when}</p>
                    </div>
                  </Link>
                  <div className="mt-3"><PartnerDisclosure kind="sponsored" /></div>
                </div>
              ) : null}

              {showArticle ? (
                <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8" data-demo-section="behind-the-product">
                  <div className="mb-4 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-neuro-navy" />
                    <h2 className="text-lg font-black text-neuro-navy">Articles &amp; Resources</h2>
                  </div>
                  <h3 className="font-bold text-neuro-navy">{p.article.title}</h3>
                  <p className="mt-1 text-[10px] text-gray-400">{p.article.date}</p>
                  <PartnerDisclosure kind="sponsored" />
                  <p className="mt-3 text-sm leading-relaxed text-gray-600">{p.article.body}</p>
                </div>
              ) : null}

              <VendorPageClient faq={p.faq} />
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-5 rounded-2xl border border-gray-100 bg-white p-6">
                <div className="flex justify-center rounded-xl bg-gray-50 p-4 text-3xl font-black text-neuro-orange">{p.initials}</div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500"><MapPin className="h-4 w-4 text-neuro-orange" /> {p.location}</div>
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Award className="h-4 w-4 text-neuro-orange" /> Founded {p.founded}</div>
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Package className="h-4 w-4 text-neuro-orange" /> {p.category}</div>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <p className="text-sm font-bold text-neuro-navy">Members unlock this perk in the portal.</p>
                  <Link href={demoHref(tier.key, "portal")} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-neuro-orange">Open Member Discounts</Link>
                </div>
                <a href={p.website} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl bg-neuro-orange py-4 text-sm font-bold text-white">
                  Visit Website <ExternalLink className="h-4 w-4" />
                </a>
                <p className="flex items-center justify-center gap-1 text-center text-[11px] text-gray-400"><Globe className="h-3 w-3" /> Clicks are tracked for {p.name}</p>
                <p className="flex items-center justify-center gap-1 text-center text-xs text-gray-400"><CheckCircle2 className="h-3 w-3" /> Verified NeuroChiro vendor</p>
                <DemoContact partnerName={p.name} />
                {tier.key !== "ally" ? <PartnerSideLink href="/partners/demo/partner-portal/doctors" label="where this question lands" /> : null}
              </div>
            </div>
          </div>

          <div className="mt-10 rounded-2xl bg-neuro-navy p-10 text-center">
            <h2 className="mb-3 font-heading text-2xl font-black text-white">Ready to Get Started with {p.name}?</h2>
            <p className="mx-auto mb-6 max-w-lg text-gray-400">Members unlock this perk in the portal.</p>
            <a href={p.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-neuro-orange px-10 py-4 text-lg font-bold text-white">
              Visit {p.name} <ExternalLink className="h-5 w-5" />
            </a>
          </div>
        </section>
        <Footer />
        <DemoBar tier={tier} page="partner-page" />
      </div>
    </DemoSiteChrome>
  );
}
