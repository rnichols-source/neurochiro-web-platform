import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink, FlaskConical, Gift, Globe, Mail, Package, Phone } from "lucide-react";
import Footer from "@/components/landing/Footer";
import DemoSiteChrome from "@/components/partner-demo/site-chrome";

// Private preview page, built for Optimal Laboratories. Hardcoded content only: nothing here reads or writes the database.
// Facts about Optimal Laboratories come only from optimallaboratories.com. The member perk is a placeholder to confirm on the call.

const LOGO = "/partners/optimal-laboratories-logo.png";
const SITE_URL = "https://optimallaboratories.com/?utm_source=neurochiro&utm_medium=partner&utm_campaign=member_perk";
const CHIROPRACTORS_URL = "https://optimallaboratories.com/pages/chiropractors?utm_source=neurochiro&utm_medium=partner&utm_campaign=member_perk";
const SAMPLES_MAILTO =
  "mailto:sgelwan@optimal-labs.com?subject=" +
  encodeURIComponent("NeuroChiro member: sample request") +
  "&body=" +
  encodeURIComponent("Hi Steven,\n\nI'm a NeuroChiro member doctor and would like to request samples of Optimal Laboratories products for my practice.\n\nPractice name:\nShipping address:\n\nThank you,");

const PRODUCTS = [
  {
    img: "/partners/optimal/vonacor.jpg",
    name: "Vonacor",
    kind: "Curcumin supplement",
    ingredients: "MicroActive Curcumin, turmeric oil, organic turmeric",
    body: "A curcumin supplement made with patented MicroActive technology, which Optimal Laboratories says increased curcumin absorption 9.7 times in an absorption study, without added black pepper extract.",
  },
  {
    img: "/partners/optimal/vonaflex-plus.png",
    name: "Vonaflex Plus",
    kind: "Topical analgesic lotion",
    ingredients: "Lidocaine HCl 4%, with Arnica Montana, white curcumin, menthyl lactate and baicalin",
    body: "A fast absorbing, non greasy topical analgesic lotion for temporary relief of pain associated with sore muscles and joints, applied where the discomfort is.",
  },
  {
    img: "/partners/optimal/fortinex.jpg",
    name: "Fortinex",
    kind: "Bone and cellular health supplement",
    ingredients: "Vitamin D3, vitamin K2, vitamin C, vitamin E, MCT, resveratrol, NAD+ and CoQ10",
    body: "A daily supplement that combines vitamin D3 and K2 for bone and spine support with CoQ10, resveratrol, vitamins C and E, MCT and NAD+ for cellular energy and antioxidant support.",
  },
];

const HIGHLIGHTS = [
  "Created by a group of physicians, pharmacists and physical therapists",
  "Vonacor was developed by Dr. Vijay Vad, a sports medicine physician at the Hospital for Special Surgery",
  "Oral supplements are gluten free, non GMO and vegan",
  "Each batch of product undergoes third party testing for purity, potency and safety",
];

const PRACTICE_PROGRAM = [
  "Free samples: chiropractors can request complimentary Vonacor and Vonaflex Plus samples, and wholesale sign ups receive free samples of all products.",
  "Wholesale program: quantity discounts on case orders of 24 or more, with wholesale pricing shown after sign up.",
  "Risk free returns: a six month full return policy on unopened products, unless expired.",
  "Easy onboarding: practices can call, email or apply online to get set up.",
];

export default function OptimalLabsPartnerPreview() {
  return (
    <DemoSiteChrome>
      <div className="min-h-dvh bg-neuro-cream" data-preview-page="optimal-labs-partner">
        <section className="relative overflow-hidden bg-neuro-navy px-6 pb-14 pt-28 text-white">
          <div className="absolute inset-0 opacity-5">
            <div className="absolute left-20 top-10 h-60 w-60 rounded-full bg-neuro-orange blur-3xl" />
            <div className="absolute bottom-10 right-20 h-40 w-40 rounded-full bg-blue-500 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-4xl">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <Link href="/marketplace" className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white">
                <ArrowLeft className="h-3 w-3" /> Marketplace
              </Link>
              <span className="inline-flex items-center rounded-full bg-[#FCEBDF] px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#8C3A12]">
                Preview built for Optimal Laboratories, not live
              </span>
            </div>
            <div className="mb-4 mt-4 flex flex-col items-start gap-6 sm:flex-row">
              <div className="flex h-28 w-full shrink-0 items-center justify-center rounded-2xl bg-white p-4 shadow-lg sm:w-56">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={LOGO} alt="Optimal Laboratories" className="h-auto w-full max-w-[200px]" />
              </div>
              <div className="flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neuro-orange">Supplements &amp; Topical Pain Relief</span>
                </div>
                <h1 className="font-heading text-3xl font-black text-white md:text-4xl">Optimal Laboratories</h1>
                <p className="mt-2 text-lg text-gray-300">Science for Better Living. Curcumin and bone health supplements, plus a topical analgesic lotion, with a wholesale program built for chiropractors.</p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5 text-sm text-gray-400"><Globe className="h-3.5 w-3.5 text-neuro-orange" /> optimallaboratories.com</span>
                  <span className="flex items-center gap-1.5 text-sm text-gray-400"><Phone className="h-3.5 w-3.5 text-neuro-orange" /> 877-522-7220</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-6 py-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-2xl border-2 border-dashed border-neuro-orange bg-white p-6" data-preview-section="member-offer">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Gift className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">NeuroChiro members-only perk</h2>
                  <span className="inline-flex items-center rounded-full bg-[#FCEBDF] px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#8C3A12]">
                    Placeholder, to confirm on our call
                  </span>
                </div>
                <p className="font-bold text-neuro-navy">Exclusive NeuroChiro member sample kit</p>
                <p className="mt-1 text-gray-600">
                  Draft idea: NeuroChiro member doctors receive a free sample kit with Vonacor, Vonaflex Plus and Fortinex, shipped free, to try with their own patients before deciding on a wholesale order.
                </p>
                <p className="mt-3 text-xs text-gray-500">Placeholder, to confirm on our call. The final offer is set together with Optimal Laboratories.</p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <h2 className="mb-4 text-lg font-black text-neuro-navy">About Optimal Laboratories</h2>
                <p className="leading-relaxed text-gray-600">
                  The Optimal Laboratories family of products was created by a group of physicians, pharmacists and physical therapists with a mission to provide high quality and effective natural supplements to promote overall health and wellness. With a focus on high quality turmeric oils and curcumin, the team researched and selected ingredients for supplements meant to be safe, effective and easily accessible.
                </p>
                <p className="mt-4 leading-relaxed text-gray-600">
                  For chiropractic practices, Optimal Laboratories offers a wholesale partnership program, and says its formulas are designed by a sports medicine physician to support mobility, comfort and recovery.
                </p>
                <p className="mt-4 text-xs text-gray-400">Source: optimallaboratories.com</p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <div className="mb-6 flex items-center gap-2">
                  <Package className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">Products</h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {PRODUCTS.map(({ img, name, kind, ingredients, body }) => (
                    <div key={name} className="flex flex-col rounded-xl border border-gray-100 bg-gray-50 p-4">
                      <div className="mb-3 flex h-44 items-center justify-center overflow-hidden rounded-lg bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt={name} className="h-full w-full object-contain" />
                      </div>
                      <h3 className="text-sm font-bold text-neuro-navy">{name}</h3>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-neuro-orange">{kind}</p>
                      <p className="mt-2 text-xs leading-relaxed text-gray-500">{body}</p>
                      <p className="mt-2 text-[11px] leading-relaxed text-gray-400"><span className="font-bold">Key ingredients:</span> {ingredients}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-gray-400">Bundles are also available: Vonacor with Fortinex, and Vonacor with Vonaflex Plus.</p>
                <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
                  Product details from optimallaboratories.com. Statements about these products have not been evaluated by the Food and Drug Administration. These products are not intended to diagnose, treat, cure, or prevent any disease.
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <div className="mb-5 flex items-center gap-2">
                  <FlaskConical className="h-5 w-5 text-green-500" />
                  <h2 className="text-lg font-black text-neuro-navy">Why Optimal Laboratories?</h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {HIGHLIGHTS.map((h) => (
                    <div key={h} className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50/50 p-4">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      <span className="text-sm text-gray-700">{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8" data-preview-section="practice-program">
                <div className="mb-5 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">Their chiropractor wholesale program</h2>
                </div>
                <ul className="space-y-3">
                  {PRACTICE_PROGRAM.map((p) => (
                    <li key={p} className="flex items-start gap-3 text-sm leading-relaxed text-gray-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neuro-orange" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-gray-400">Source: optimallaboratories.com/pages/chiropractors</p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8" data-preview-section="wallet-card">
                <div className="mb-2 flex items-center gap-2">
                  <Gift className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">How it shows up in the doctor portal</h2>
                </div>
                <p className="mb-4 text-sm text-gray-600">Member doctors would see Optimal Laboratories as a perk card under Member Discounts.</p>
                <div className="max-w-sm rounded-xl border border-[#E7E2D8] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex h-14 items-center rounded-lg bg-gray-50 px-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={LOGO} alt="Optimal Laboratories" className="h-10 w-auto" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-neuro-orange">Supplements &amp; Topical Pain Relief</p>
                  <p className="mt-1 font-bold text-neuro-navy">Exclusive NeuroChiro member sample kit</p>
                  <p className="mt-1 text-xs text-gray-500">Placeholder, to confirm on our call</p>
                  <span className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white">Reveal code</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-5 rounded-2xl border border-gray-100 bg-white p-6">
                <div className="flex justify-center rounded-xl bg-gray-50 p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={LOGO} alt="Optimal Laboratories" className="h-auto w-full max-w-[180px]" />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Globe className="h-4 w-4 text-neuro-orange" /> optimallaboratories.com</div>
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Package className="h-4 w-4 text-neuro-orange" /> Supplements &amp; Topical Pain Relief</div>
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Mail className="h-4 w-4 text-neuro-orange" /> sgelwan@optimal-labs.com</div>
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Phone className="h-4 w-4 text-neuro-orange" /> 877-522-7220</div>
                </div>
                <a
                  href={SAMPLES_MAILTO}
                  data-cta="request-optimal-samples"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-neuro-orange py-4 text-sm font-bold text-white"
                >
                  Request samples / contact <Mail className="h-4 w-4" />
                </a>
                <a
                  href={SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cta="visit-optimal-labs"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-neuro-navy py-4 text-sm font-bold text-white"
                >
                  Visit Optimal Laboratories <ExternalLink className="h-4 w-4" />
                </a>
                <p className="flex items-center justify-center gap-1 text-center text-[11px] text-gray-400"><Globe className="h-3 w-3" /> Links to their site are tagged as coming from NeuroChiro</p>
                <a href={CHIROPRACTORS_URL} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center text-center text-sm font-bold text-neuro-orange">
                  See their chiropractor program
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 rounded-2xl bg-neuro-navy p-10 text-center">
            <h2 className="mb-3 font-heading text-2xl font-black text-white">Want to try Optimal Laboratories?</h2>
            <p className="mx-auto mb-6 max-w-lg text-gray-400">Request samples or ask about wholesale for your practice by emailing Steven Gelwan at Optimal Laboratories.</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a href={SAMPLES_MAILTO} data-cta="request-optimal-samples-bottom" className="inline-flex items-center gap-2 rounded-xl bg-neuro-orange px-8 py-4 text-lg font-bold text-white">
                Request samples / contact <Mail className="h-5 w-5" />
              </a>
              <a href={SITE_URL} target="_blank" rel="noopener noreferrer" data-cta="visit-optimal-labs-bottom" className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-8 py-4 text-lg font-bold text-white">
                Visit their site <ExternalLink className="h-5 w-5" />
              </a>
            </div>
          </div>
        </section>
        <Footer />
        <div className="h-24" aria-hidden />
        <div data-preview-bar className="fixed inset-x-0 bottom-0 z-[60] border-t-4 border-[#D66829] bg-[#1E2D3B] px-4 py-3 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.2)]">
          <div className="mx-auto max-w-6xl">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#F4A86F]">Preview built for Optimal Laboratories, not live</p>
            <p className="mt-1 text-sm leading-snug text-white/90">This is how Optimal Laboratories could appear on neurochiro.co as a NeuroChiro partner. The members-only perk is a placeholder, to confirm on our call.</p>
          </div>
        </div>
      </div>
    </DemoSiteChrome>
  );
}
