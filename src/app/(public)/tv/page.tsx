import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { BarChart3, MessageSquare, Package, Plug, QrCode, RefreshCw, Tv } from 'lucide-react'
import Footer from '@/components/landing/Footer'
import { dollars, TV_PRICES } from '@/lib/tv/plans'
import { tvViewer } from '@/lib/tv/member'
import { guaranteeCopy, guaranteeMode, TV_DEMO, visibleTestimonials } from '@/lib/tv/page-config'
import { TvPricing } from './TvPricing'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'NeuroChiro TV | Waiting-room TV for nervous system chiropractors',
  description:
    'A new patient education episode on your waiting-room TV every day, with a QR code for your office that shows how many patients scan. We ship the player box, you plug it in, and it updates itself.',
  alternates: { canonical: 'https://neurochiro.co/tv' },
  openGraph: {
    title: 'NeuroChiro TV',
    description: 'A new patient education episode on your waiting-room TV every day, with QR scan counts for your office.',
    url: 'https://neurochiro.co/tv',
    images: [{ url: 'https://neurochiro.co/tv/jan/nervous-system.webp', width: 1280, height: 720 }],
  },
}

const STEPS = [
  { icon: Tv, title: 'Pick your plan', body: 'Branded or Custom, monthly or annual, and how many TVs you have. Checkout takes two minutes.' },
  { icon: Package, title: 'We ship the box', body: 'A small player box arrives set up for your office. No apps, no logins, nothing to configure.' },
  { icon: Plug, title: 'Plug in', body: "Plug it into your TV's HDMI port and connect to Wi-Fi. That is the whole setup." },
  { icon: RefreshCw, title: 'A new episode every day', body: 'Each day brings a fresh episode of about 45 seconds. It updates itself, so there is nothing to download or schedule.' },
]

const SLIDES = [
  { src: '/tv/jan/heavy.webp', alt: 'Episode still: January can feel heavy, with a checklist of winter stressors' },
  { src: '/tv/jan/nervous-system.webp', alt: 'Episode still: meet the system that runs you, your brain sends a message and your spinal cord carries it' },
  { src: '/tv/jan/adjustment.webp', alt: 'Episode still: what an adjustment actually is, find, adjust and re-check' },
  { src: '/tv/jan/quiz.webp', alt: 'Episode still: a quick quiz, how many nerve cells are in your brain' },
  { src: '/tv/jan/myth.webp', alt: 'Episode still: myth or fact, your nervous system runs your heartbeat without you thinking about it' },
  { src: '/tv/jan/breathe.webp', alt: 'Episode still: breathe in for 4, out for 6, a breathing exercise patients can try in their chair' },
]

const LINEUP = [
  'Neuro, a friendly cartoon nervous system, as your host',
  'Quick quizzes with real answers and real sources',
  'Myth or fact rounds that start good conversations',
  'What a nervous system chiropractor does, in plain language',
  'A breathing exercise patients can try in their chair',
  'Seasonal episodes, like a New Year welcome in January',
  'Your office spotlight and promos (Custom)',
]

const RECEIPTS = [
  { icon: QrCode, title: 'A QR code that is yours', body: 'Every office gets its own codes, so a scan is a scan for your practice. Patients point a phone at the screen and land on your NeuroChiro profile.' },
  { icon: MessageSquare, title: 'A note goes straight to you', body: 'On closing slides patients can send your office a quick note. It arrives in your NeuroChiro inbox like any other patient request.' },
  { icon: BarChart3, title: 'Numbers you can see', body: 'Scan counts live in your member portal, and a short report lands in your inbox each month. We count scans, not people. We never show you who scanned unless they write to you.' },
]

function buildFaq(hasGuarantee: boolean, guaranteeBody: string | null) {
  const items: { q: string; a: string }[] = [
    {
      q: 'What do I need?',
      a: "A TV with an HDMI port and Wi-Fi in your office. That's it. We send the player box, the power cable and a short HDMI cable.",
    },
    {
      q: 'How does it update?',
      a: 'A new episode of about 45 seconds plays every day, with seasonal episodes mixed in. The player gets new episodes by itself. You never have to touch it.',
    },
    {
      q: 'What does a patient see?',
      a: 'A short, animated episode written for a waiting room: plain language, big text you can read from across the room, quizzes and myth or fact rounds, and a QR code for your office. Nothing promises results.',
    },
    {
      q: 'How do the QR codes work?',
      a: 'Your office gets its own QR codes. A patient who scans one lands on your NeuroChiro profile, or on a short form to send your office a note. We count the scans per office and show you the totals in your member portal and in a monthly email. We do not see or share who scanned unless they send you a note.',
    },
    {
      q: "What's the difference between Branded and Custom?",
      a: 'Branded is the daily NeuroChiro show with your practice name and your QR codes. Custom is built around your logo, colors, photos, services and current offer, and you get your own spotlight slide every month.',
    },
    {
      q: 'How do changes work on Custom?',
      a: 'You get one round of changes each month. Send them by the 20th and they go live with the next month of episodes on the 1st.',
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
      a: 'Yes. Every episode is written for a waiting room: plain language, real sources for every number, and nothing that promises results. It helps patients understand their nervous system and start better conversations with you.',
    },
  ]
  if (hasGuarantee && guaranteeBody) items.push({ q: 'Is there a guarantee?', a: guaranteeBody })
  items.push({
    q: 'Can I cancel?',
    a: 'Yes, any time, yourself. Open the billing link in your welcome email, or the NeuroChiro TV page in your member portal, and choose Cancel. Monthly plans renew each month until you cancel, and the screen keeps running through the month you paid for. Annual plans run for the year you paid for.',
  })
  return items
}

export default async function NeuroChiroTvPage() {
  const viewer = await tvViewer()
  const mode = guaranteeMode()
  const guarantee = guaranteeCopy(mode)
  const testimonials = visibleTestimonials()
  const faq = buildFaq(Boolean(guarantee), guarantee?.body ?? null)
  return (
    <div className="min-h-dvh bg-neuro-cream">
      <main data-nc-tv="ready">
        <section className="bg-neuro-navy pb-16 pt-28 text-white md:pb-24 md:pt-32">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-2">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">New from NeuroChiro</p>
              <h1 className="mt-3 text-4xl font-black leading-tight text-white md:text-6xl">NeuroChiro TV</h1>
              <p className="mt-4 text-xl font-bold text-white/90 md:text-2xl">A new episode on your waiting-room TV every day.</p>
              <p className="mt-4 text-base text-white/75">
                Short, friendly episodes that teach patients about their nervous system, each with a QR code for your office. We ship the player box, you plug it in, and it updates itself.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#pricing" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink">
                  See plans
                </a>
                <a href="#preview" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-6 text-base font-bold text-white hover:bg-white/10">
                  Watch a preview
                </a>
              </div>
              <p className="mt-4 text-sm text-white/60">
                From {dollars(TV_PRICES.plan.member.branded.monthly)}/mo for members. Open to every chiropractor.
                {guarantee ? ` ${guarantee.short}.` : ''}
              </p>
            </div>
            <div className="relative">
              <div className="rounded-[28px] bg-black p-3 shadow-2xl ring-1 ring-white/10 md:p-4">
                <div className="overflow-hidden rounded-2xl">
                  <Image src="/tv/jan/nervous-system.webp" alt="NeuroChiro TV episode: meet the system that runs you" width={1280} height={720} priority className="h-auto w-full" />
                </div>
              </div>
              <div className="mx-auto h-6 w-24 bg-gradient-to-b from-black to-neuro-navy" aria-hidden />
              <div className="mx-auto h-2 w-48 rounded-full bg-black/60" aria-hidden />
            </div>
          </div>
        </section>

        <section id="preview" aria-labelledby="preview-title" className="mx-auto max-w-4xl scroll-mt-24 px-5 py-16 md:py-20">
          <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Preview</p>
          <h2 id="preview-title" className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">See what your patients see</h2>
          <div className="mt-6 overflow-hidden rounded-3xl bg-black shadow-xl ring-1 ring-neuro-navy/10" data-tv-demo={TV_DEMO.src ? 'video' : 'placeholder'}>
            {TV_DEMO.src ? (
              <video controls playsInline preload="none" poster={TV_DEMO.poster} className="aspect-video w-full" aria-label="A 10 second preview of a NeuroChiro TV episode">
                <source src={TV_DEMO.src} type="video/mp4" />
                Your browser cannot play this video.
              </video>
            ) : (
              <div className="relative aspect-video w-full">
                <Image src={TV_DEMO.poster} alt="" fill sizes="(min-width: 896px) 896px, 100vw" className="object-cover opacity-60" />
                <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                  <p className="rounded-2xl bg-neuro-navy/90 px-5 py-4 text-base font-bold text-white">The January preview is on its way.</p>
                </div>
              </div>
            )}
          </div>
          <p className="mt-3 text-sm text-gray-600">{TV_DEMO.caption}</p>
        </section>

        <section aria-labelledby="how" className="bg-white py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-5">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">How it works</p>
            <h2 id="how" className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">Four steps. Then it runs itself.</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="rounded-3xl bg-neuro-cream p-6 ring-1 ring-neuro-navy/10">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neuro-orange text-lg font-black text-white">{index + 1}</span>
                    <step.icon className="h-6 w-6 text-neuro-navy" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-xl font-black text-neuro-navy">{step.title}</h3>
                  <p className="mt-2 text-sm text-gray-600">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="slides" aria-labelledby="on-screen" className="py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-5">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">What&apos;s on screen</p>
            <h2 id="on-screen" className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">A new episode every day. About 45 seconds each.</h2>
            <p className="mt-3 max-w-2xl text-gray-600">
              Bold, easy to read from across the room, and written for patients. Here are a few moments from our January episodes.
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
                <h3 className="text-xl font-black text-neuro-navy">What the daily show is made of</h3>
                <ul className="mt-4 grid gap-2 text-sm text-gray-700">
                  {LINEUP.map((item) => (
                    <li key={item} className="flex gap-2"><span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-neuro-orange" aria-hidden />{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-white p-6 ring-1 ring-neuro-navy/10">
                <p className="font-black text-neuro-navy">Written for a waiting room</p>
                <p className="mt-2 text-sm text-gray-600">
                  Plain language, real sources for every number, and nothing that promises results. Patients learn how their nervous system works and start better conversations with you.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="receipts" className="bg-neuro-navy py-16 text-white md:py-20">
          <div className="mx-auto max-w-6xl px-5">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">QR receipts</p>
            <h2 id="receipts" className="mt-2 text-3xl font-black text-white md:text-4xl">See what your screen does for your office</h2>
            <p className="mt-3 max-w-2xl text-white/75">Most waiting-room TVs are a guess. This one counts.</p>
            <ul className="mt-8 grid gap-6 md:grid-cols-3">
              {RECEIPTS.map((item) => (
                <li key={item.title} className="rounded-3xl bg-white/10 p-6 ring-1 ring-white/10">
                  <item.icon className="h-7 w-7 text-neuro-orange" aria-hidden />
                  <h3 className="mt-4 text-xl font-black text-white">{item.title}</h3>
                  <p className="mt-2 text-sm text-white/75">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {testimonials.length > 0 ? (
          <section aria-labelledby="voices" className="mx-auto max-w-6xl px-5 py-16 md:py-20" data-tv-testimonials="shown">
            <h2 id="voices" className="text-3xl font-black text-neuro-navy md:text-4xl">From offices on NeuroChiro TV</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {testimonials.map((t) => (
                <figure key={`${t.name}-${t.approvedOn}`} className="rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
                  <blockquote className="text-base text-neuro-navy">&ldquo;{t.quote}&rdquo;</blockquote>
                  <figcaption className="mt-4 text-sm font-bold text-gray-700">{t.name}, {t.practice}{t.city ? `, ${t.city}` : ''}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <section id="pricing" aria-labelledby="plans" className="mx-auto max-w-5xl scroll-mt-24 px-5 py-16 md:py-20">
          <p className="text-center text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Plans</p>
          <h2 id="plans" className="mt-2 text-center text-3xl font-black text-neuro-navy md:text-4xl">Pick your plan</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-gray-600">
            {viewer.audience === 'member'
              ? 'You are signed in as a NeuroChiro member, so you see member prices.'
              : 'Open to every chiropractor. NeuroChiro members pay less.'}
          </p>
          {guarantee ? (
            <div className="mx-auto mt-6 max-w-2xl rounded-2xl bg-white p-5 text-center ring-1 ring-neuro-orange/40" data-tv-guarantee={mode}>
              <p className="text-lg font-black text-neuro-navy">{guarantee.title}</p>
              <p className="mt-1 text-sm text-gray-600">{guarantee.body}</p>
            </div>
          ) : null}
          <div className="mt-8">
            <TvPricing initialAudience={viewer.audience} signedIn={viewer.signedIn} guarantee={mode} />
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
              {faq.map((item) => (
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
