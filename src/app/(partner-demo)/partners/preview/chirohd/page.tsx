import Link from "next/link";
import { ArrowLeft, Award, Calendar, CheckCircle2, ClipboardList, ExternalLink, Globe, Gift, Lock, MapPin, Mic2, Package, Smartphone, Star, Stethoscope } from "lucide-react";
import Footer from "@/components/landing/Footer";
import DemoSiteChrome from "@/components/partner-demo/site-chrome";

// Private preview page, built for ChiroHD. Hardcoded content only: nothing here reads or writes the database.
// Facts about ChiroHD come from chirohd.com. Placeholders are marked [like this].

const CHIROHD_SITE = "https://www.chirohd.com";
const DEMO_URL = "https://content.chirohd.com/demo?utm_source=neurochiro&utm_medium=partner_page&utm_campaign=chirohd_preview";

const WHAT_IT_DOES = [
  { icon: Smartphone, title: "Patient app", body: "Scheduling and check-in from the ChiroHD patient app, including family check-in. Patients can manage appointments and view x-rays." },
  { icon: Calendar, title: "Scheduling", body: "Drag and drop scheduling, bulk scheduling, appointment reminders by text, and real-time appointment status." },
  { icon: ClipboardList, title: "Charting", body: "Auditable notes with custom smart macros or built-in templates, adjusting preferences, and trends over time." },
  { icon: Stethoscope, title: "Reporting, engagement and billing", body: "Reporting and engagement tools, plus insurance and marketing add-ons. ChiroHD also just announced it acquired ChiroBilling." },
];

const HIGHLIGHTS = [
  "Cloud chiropractic EHR that runs in a single browser tab",
  "Works on any browser and any device, always current",
  "No software installation and no on-site server updates",
  "Built to run the whole practice: schedule, notes, billing and reporting",
];

export default function ChiroHdPartnerPreview() {
  return (
    <DemoSiteChrome>
      <div className="min-h-dvh bg-neuro-cream" data-preview-page="chirohd-partner">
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
                Preview built for ChiroHD, not live
              </span>
            </div>
            <div className="mb-4 mt-4 flex flex-col items-start gap-6 sm:flex-row">
              <div className="flex h-24 w-full shrink-0 items-center justify-center rounded-2xl bg-white p-4 shadow-lg sm:w-56">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/partners/chirohd-logo.svg" alt="ChiroHD" className="h-auto w-full max-w-[200px]" />
              </div>
              <div className="flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neuro-orange">Practice Software &amp; EHR</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-neuro-orange/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-neuro-orange">
                    <Star className="h-3 w-3" /> NeuroChiro Partner
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-yellow-300">
                    <Lock className="h-3 w-3" /> Exclusive Practice Software Partner
                  </span>
                </div>
                <h1 className="font-heading text-3xl font-black text-white md:text-4xl">ChiroHD</h1>
                <p className="mt-2 text-lg text-gray-300">Practice management, simplified. An EHR engineered from the cloud up to run your entire practice in a single browser tab.</p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5 text-sm text-gray-400"><Globe className="h-3.5 w-3.5 text-neuro-orange" /> chirohd.com</span>
                  <span className="flex items-center gap-1.5 text-sm text-gray-400"><MapPin className="h-3.5 w-3.5 text-neuro-orange" /> [Location]</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-6 py-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-2xl border-2 border-neuro-orange bg-white p-6" data-preview-section="member-offer">
                <div className="mb-2 flex items-center gap-2">
                  <Gift className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">NeuroChiro member offer</h2>
                </div>
                <p className="font-bold text-neuro-navy">[Your offer here]</p>
                <p className="mt-1 text-gray-600">Members unlock this perk in the doctor portal under Member Discounts.</p>
                <p className="mt-3 text-xs text-gray-500">Placeholder. The real offer is set when the partnership is final.</p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8" data-preview-section="dr-ray">
                <div className="mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <h2 className="text-lg font-black text-neuro-navy">Trusted in our own practice</h2>
                </div>
                <p className="leading-relaxed text-gray-700">I use ChiroHD for my own SOAP notes at my clinic.</p>
                <p className="mt-3 text-sm font-bold text-neuro-navy">Dr. Ray Nichols, founder of NeuroChiro</p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <h2 className="mb-4 text-lg font-black text-neuro-navy">About ChiroHD</h2>
                <p className="leading-relaxed text-gray-600">
                  ChiroHD is a cloud-based chiropractic EHR built to run an entire practice on your own terms, the way you want, within a single browser tab. It runs on any browser on any device and is always current, with no software installation and no on-site server updates.
                </p>
                <p className="mt-4 text-xs text-gray-400">Source: chirohd.com</p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <div className="mb-5 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <h2 className="text-lg font-black text-neuro-navy">Why ChiroHD?</h2>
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

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8">
                <div className="mb-6 flex items-center gap-2">
                  <Package className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">What ChiroHD does</h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {WHAT_IT_DOES.map(({ icon: Icon, title, body }) => (
                    <div key={title} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                      <Icon className="h-6 w-6 text-neuro-orange" />
                      <h3 className="mt-2 text-sm font-bold text-neuro-navy">{title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">{body}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8" data-preview-section="weekly-adjustment">
                <div className="mb-4 flex items-center gap-2">
                  <Mic2 className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">Featured on The Weekly Adjustment</h2>
                </div>
                <div className="flex items-center gap-4 rounded-xl border border-dashed border-neuro-orange/50 bg-neuro-cream p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FCEBDF]"><Mic2 className="h-6 w-6 text-neuro-orange" /></div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">Coming soon</p>
                    <p className="font-bold text-neuro-navy">ChiroHD on The Weekly Adjustment</p>
                    <p className="text-xs text-gray-500">[Date to be scheduled]. A live segment with member doctors on how ChiroHD fits a nervous system practice.</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8" data-preview-section="wallet-card">
                <div className="mb-2 flex items-center gap-2">
                  <Gift className="h-5 w-5 text-neuro-orange" />
                  <h2 className="text-lg font-black text-neuro-navy">How it shows up in the doctor portal</h2>
                </div>
                <p className="mb-4 text-sm text-gray-600">Member doctors see ChiroHD as a perk card under Member Discounts.</p>
                <div className="max-w-sm rounded-xl border border-[#E7E2D8] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex h-12 items-center rounded-lg bg-gray-50 px-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/partners/chirohd-logo.svg" alt="ChiroHD" className="h-6 w-auto" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-neuro-orange">Practice Software &amp; EHR</p>
                  <p className="mt-1 font-bold text-neuro-navy">[Your offer here]</p>
                  <p className="mt-1 text-xs text-gray-500">Exclusive Practice Software Partner</p>
                  <span className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white">Reveal code</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-5 rounded-2xl border border-gray-100 bg-white p-6">
                <div className="flex justify-center rounded-xl bg-gray-50 p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/partners/chirohd-logo.svg" alt="ChiroHD" className="h-auto w-full max-w-[180px]" />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Globe className="h-4 w-4 text-neuro-orange" /> chirohd.com</div>
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Package className="h-4 w-4 text-neuro-orange" /> Practice Software &amp; EHR</div>
                  <div className="flex items-center gap-2 text-sm text-gray-500"><Award className="h-4 w-4 text-neuro-orange" /> Exclusive Practice Software Partner</div>
                </div>
                <a
                  href={DEMO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cta="book-chirohd-demo"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-neuro-orange py-4 text-sm font-bold text-white"
                >
                  Book a ChiroHD demo <ExternalLink className="h-4 w-4" />
                </a>
                <p className="flex items-center justify-center gap-1 text-center text-[11px] text-gray-400"><Globe className="h-3 w-3" /> Clicks are tracked for ChiroHD</p>
                <a href={CHIROHD_SITE} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center text-sm font-bold text-neuro-orange">
                  Visit chirohd.com
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 rounded-2xl bg-neuro-navy p-10 text-center">
            <h2 className="mb-3 font-heading text-2xl font-black text-white">Ready to see ChiroHD?</h2>
            <p className="mx-auto mb-6 max-w-lg text-gray-400">Book a demo with the ChiroHD team and see how it can run your practice.</p>
            <a href={DEMO_URL} target="_blank" rel="noopener noreferrer" data-cta="book-chirohd-demo" className="inline-flex items-center gap-2 rounded-xl bg-neuro-orange px-10 py-4 text-lg font-bold text-white">
              Book a ChiroHD demo <ExternalLink className="h-5 w-5" />
            </a>
          </div>
        </section>
        <Footer />
        <div className="h-24" aria-hidden />
        <div data-preview-bar className="fixed inset-x-0 bottom-0 z-[60] border-t-4 border-[#D66829] bg-[#1E2D3B] px-4 py-3 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.2)]">
          <div className="mx-auto max-w-6xl">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#F4A86F]">Preview built for ChiroHD, not live</p>
            <p className="mt-1 text-sm leading-snug text-white/90">This is how ChiroHD would appear on neurochiro.co as our Exclusive Practice Software Partner. Offer, location and dates are placeholders.</p>
          </div>
        </div>
      </div>
    </DemoSiteChrome>
  );
}
