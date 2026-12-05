import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { CalendarClock, Package, Plug, QrCode, RefreshCw, Tv } from 'lucide-react'
import Footer from '@/components/landing/Footer'
import { dollars, TV_PRICES } from '@/lib/tv/plans'
import { tvViewer } from '@/lib/tv/member'
import { TvPricing } from './TvPricing'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'NeuroChiro TV | Waiting-room TV for nervous system chiropractors',
  description:
    'A new patient education slideshow on your waiting-room TV every month. We ship the player box, you plug it in, and it updates itself on the 1st.',
  alternates: { canonical: 'https://neurochiro.co/tv' },
  openGraph: {
    title: 'NeuroChiro TV',
    description: 'A new patient education slideshow on your waiting-room TV every month.',
    url: 'https://neurochiro.co/tv',
    images: [{ url: 'https://neurochiro.co/tv/02-did-you-know-86-billion.webp', width: 1280, height: 720 }],
  },
}

const STEPS = [
  { icon: Tv, title: 'Pick your plan', body: 'Branded or Custom, monthly or annual, and how many TVs you have. Checkout takes two minutes.' },
  { icon: Package, title: 'We ship the box', body: 'A small player box arrives set up for your office. No apps, no logins, nothing to configure.' },
  { icon: Plug, title: 'Plug in. It updates itself.', body: "Plug it into your TV's HDMI port and connect to Wi-Fi. A fresh slideshow goes live on the 1st of every month." },
]

const SLIDES = [
  { src: '/tv/v3-86-billion.webp', alt: 'Slide: your brain has about 86 billion nerve cells' },
  { src: '/tv/v3-two-gears.webp', alt: 'Slide: your nervous system has two gears, go mode and rest mode' },
  { src: '/tv/v3-myth-the-pop.webp', alt: 'Slide: myth or fact, the pop is the adjustment' },
  { src: '/tv/v3-kids-1-million.webp', alt: 'Slide: over 1 million new brain connections form every second in the first few years of life' },
  { src: '/tv/v3-sleep-1-in-3.webp', alt: 'Slide: 1 in 3 U.S. adults do not get enough sleep' },
  { src: '/tv/v3-posture-check.webp', alt: 'Slide: posture check, right now' },
]

const LINEUP = [
  'A monthly welcome slide',
  'Did you know? facts with real sources',
  'What a nervous system chiropractor does',
  'Stress, sleep and screen habits',
  'Kids and the nervous system',
  'Myth or fact',
  'A breathing exercise patients can try while they wait',
  'Your office spotlight and promos (Custom)',
  'A QR code to your NeuroChiro profile',
]

const FAQ = [
  {
    q: 'What do I need?',
    a: "A TV with an HDMI port and Wi-Fi in your office. That's it. We send the player box, the power cable and a short HDMI cable.",
  },
  {
    q: 'How does it update?',
    a: 'We build a new slideshow of about 25 slides every month, with seasonal slides mixed in. It goes live on every NeuroChiro TV screen on the 1st, automatically. You never have to touch it.',
  },
  {
    q: "What's the difference between Branded and Custom?",
    a: 'Branded is the monthly NeuroChiro slideshow with your practice name and a QR code to your NeuroChiro profile. Custom is built around your logo, colors, photos, services and current offer, and you get your own spotlight slide every month.',
  },
  {
    q: 'How do changes work on Custom?',
    a: 'You get one round of changes each month. Send them by the 20th and they go live with the next slideshow on the 1st.',
  },
  {
    q: 'Can I put a promo or event on the screen?',
    a: 'Yes. Custom includes one request a month, like an event, a new service or a spotlight update, from your personal request link. Dated promos need 5 business days, can run up to 60 days, and come off the screen on their end date. On Branded, send the idea and we will reply with options.',
  },
  {
    q: 'Do I have to be a NeuroChiro member?',
    a: `No. Any chiropractor can sign up. Members pay less: Branded is ${dollars(TV_PRICES.plan.member.branded.monthly)}/mo for members and ${dollars(TV_PRICES.plan.nonmember.branded.monthly)}/mo for non-members.`,
  },
  {
    q: 'What about the player box?',
    a: `It is free on annual plans. Monthly plans pay a one-time ${dollars(TV_PRICES.hardware)} hardware fee per TV.`,
  },
  {
    q: 'I have more than one TV.',
    a: `Add them at checkout. Each extra TV in the same office is ${dollars(TV_PRICES.extraScreen.monthly)}/mo or ${dollars(TV_PRICES.extraScreen.annual)}/yr and gets its own player box.`,
  },
  {
    q: 'Is the content safe to show patients?',
    a: 'Yes. Every slide is written for a waiting room: plain language, real sources for every number, and nothing that promises results. It helps patients understand their nervous system and start better conversations with you.',
  },
  {
    q: 'Can I cancel?',
    a: 'Monthly plans renew each month until you cancel, and the screen keeps running through the month you paid for. Annual plans run for the year you paid for. To cancel, email support@neurochirodirectory.com.',
  },
]

export default async function NeuroChiroTvPage() {
  const viewer = await tvViewer()
  return (
    <div className="min-h-dvh bg-neuro-cream">
      <main data-nc-tv="ready">
        <section className="bg-neuro-navy pb-16 pt-28 text-white md:pb-24 md:pt-32">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-2">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">New from NeuroChiro</p>
              <h1 className="mt-3 text-4xl font-black leading-tight text-white md:text-6xl">NeuroChiro TV</h1>
              <p className="mt-4 text-xl font-bold text-white/90 md:text-2xl">Your waiting room, teaching patients about their nervous system.</p>
              <p className="mt-4 text-base text-white/75">
                A new patient education slideshow on your waiting-room TV every month. We ship the player box, you plug it in, and it updates itself on the 1st.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#pricing" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink">
                  See plans
                </a>
                <a href="#slides" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-6 text-base font-bold text-white hover:bg-white/10">
                  See this month&apos;s slides
                </a>
              </div>
              <p className="mt-4 text-sm text-white/60">
                From {dollars(TV_PRICES.plan.member.branded.monthly)}/mo for members. Open to every chiropractor.
              </p>
            </div>
            <div className="relative">
              <div className="rounded-[28px] bg-black p-3 shadow-2xl ring-1 ring-white/10 md:p-4">
                <div className="overflow-hidden rounded-2xl">
                  <Image src="/tv/v3-while-you-wait.webp" alt="NeuroChiro TV slide: while you wait, meet the system that runs you" width={1280} height={720} priority className="h-auto w-full" />
                </div>
              </div>
              <div className="mx-auto h-6 w-24 bg-gradient-to-b from-black to-neuro-navy" aria-hidden />
              <div className="mx-auto h-2 w-48 rounded-full bg-black/60" aria-hidden />
            </div>
          </div>
        </section>

        <section aria-labelledby="how" className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">How it works</p>
          <h2 id="how" className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">Three steps. Then it runs itself.</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-neuro-navy/10">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neuro-orange text-lg font-black text-white">{index + 1}</span>
                  <step.icon className="h-6 w-6 text-neuro-navy" aria-hidden />
                </div>
                <h3 className="mt-4 text-xl font-black text-neuro-navy">{step.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="slides" aria-labelledby="on-screen" className="bg-white py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-5">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">What&apos;s on screen</p>
            <h2 id="on-screen" className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">About 25 slides. About 9 seconds each. New every month.</h2>
            <p className="mt-3 max-w-2xl text-gray-600">
              Bold, easy to read from across the room, and written for patients. Here are a few slides from this month&apos;s show.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SLIDES.map((slide) => (
                <figure key={slide.src} className="overflow-hidden rounded-2xl bg-neuro-navy shadow-sm ring-1 ring-neuro-navy/10">
                  <Image src={slide.src} alt={slide.alt} width={1280} height={720} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-auto w-full" />
                </figure>
              ))}
            </div>
            <div className="mt-10 grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="text-xl font-black text-neuro-navy">The monthly lineup</h3>
                <ul className="mt-4 grid gap-2 text-sm text-gray-700">
                  {LINEUP.map((item) => (
                    <li key={item} className="flex gap-2"><span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-neuro-orange" aria-hidden />{item}</li>
                  ))}
                </ul>
              </div>
              <div className="grid gap-4">
                <div className="flex gap-4 rounded-2xl bg-neuro-cream p-5">
                  <RefreshCw className="h-6 w-6 flex-none text-neuro-orange-ink" aria-hidden />
                  <div>
                    <p className="font-black text-neuro-navy">Live on the 1st, automatically</p>
                    <p className="mt-1 text-sm text-gray-600">Every screen gets the new show at the same time. Nothing to download.</p>
                  </div>
                </div>
                <div className="flex gap-4 rounded-2xl bg-neuro-cream p-5">
                  <QrCode className="h-6 w-6 flex-none text-neuro-orange-ink" aria-hidden />
                  <div>
                    <p className="font-black text-neuro-navy">A QR code to your profile</p>
                    <p className="mt-1 text-sm text-gray-600">Patients scan it to save your info and share you with family and friends.</p>
                  </div>
                </div>
                <div className="flex gap-4 rounded-2xl bg-neuro-cream p-5">
                  <CalendarClock className="h-6 w-6 flex-none text-neuro-orange-ink" aria-hidden />
                  <div>
                    <p className="font-black text-neuro-navy">Custom changes by the 20th</p>
                    <p className="mt-1 text-sm text-gray-600">On Custom, send your offer or spotlight update by the 20th and it goes live on the 1st.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" aria-labelledby="plans" className="mx-auto max-w-5xl scroll-mt-24 px-5 py-16 md:py-20">
          <p className="text-center text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Plans</p>
          <h2 id="plans" className="mt-2 text-center text-3xl font-black text-neuro-navy md:text-4xl">Pick your plan</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-gray-600">
            {viewer.audience === 'member'
              ? 'You are signed in as a NeuroChiro member, so you see member prices.'
              : 'Open to every chiropractor. NeuroChiro members pay less.'}
          </p>
          <div className="mt-8">
            <TvPricing initialAudience={viewer.audience} signedIn={viewer.signedIn} />
          </div>
          <div className="mt-10 grid gap-4 text-sm text-gray-700 md:grid-cols-3">
            <div className="rounded-2xl bg-white p-5 ring-1 ring-neuro-navy/10">
              <p className="font-black text-neuro-navy">Player box</p>
              <p className="mt-1">Free on annual plans. {dollars(TV_PRICES.hardware)} one time per TV on monthly plans.</p>
            </div>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-neuro-navy/10">
              <p className="font-black text-neuro-navy">Extra TVs</p>
              <p className="mt-1">{dollars(TV_PRICES.extraScreen.monthly)}/mo or {dollars(TV_PRICES.extraScreen.annual)}/yr for each extra TV in the same office.</p>
            </div>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-neuro-navy/10">
              <p className="font-black text-neuro-navy">Custom setup</p>
              <p className="mt-1">{dollars(TV_PRICES.setup.member)} one time for members, {dollars(TV_PRICES.setup.nonmember)} for non-members.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="faq" className="bg-white py-16 md:py-20">
          <div className="mx-auto max-w-3xl px-5">
            <h2 id="faq" className="text-3xl font-black text-neuro-navy md:text-4xl">Questions</h2>
            <div className="mt-6 divide-y divide-neuro-navy/10">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-neuro-navy">
                    {item.q}
                    <span className="text-xl text-neuro-orange-ink transition group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-2 text-sm text-gray-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-neuro-navy py-16 text-white">
          <div className="mx-auto max-w-4xl px-5 text-center">
            <h2 className="text-3xl font-black text-white md:text-4xl">Put your waiting room to work</h2>
            <p className="mx-auto mt-3 max-w-2xl text-white/75">
              Patients spend minutes looking at that TV. Give them something worth watching, and a reason to ask you about their nervous system.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <a href="#pricing" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink">
                Get NeuroChiro TV
              </a>
              <Link href="/contact?topic=tv" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-6 text-base font-bold text-white hover:bg-white/10">
                Ask a question
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
