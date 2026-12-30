import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { BarChart3, MessageSquare, Package, Plug, QrCode, RefreshCw, Tv } from 'lucide-react'
import Footer from '@/components/landing/Footer'
import { checkoutIsOpen } from '@/lib/tv/checkout-window'
import { isPrepayPeriod, TV_PLAN_START_LABEL } from '@/lib/tv/prepay'
import { dollars, TV_PRICES } from '@/lib/tv/plans'
import { currentFoundingState } from '@/lib/tv/founding-count'
import { foundingCounterCopy, TV_FOUNDING_CAP, TV_FOUNDING_CLOSES_LABEL, TV_LAUNCH_LABEL, TV_SWITCH_COPY } from '@/lib/tv/founding'
import { tvViewer } from '@/lib/tv/member'
import { BASIC_DEMO, BASIC_SLIDES, CUSTOM_DEMO, CUSTOM_EXAMPLE_COPY, CUSTOM_SLIDES, SHOW_BURD_BRANDING, TV_HERO, visibleTestimonials } from '@/lib/tv/page-config'
import { TvPricing } from './TvPricing'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'NeuroChiro TV | Waiting-room TV for nervous system chiropractors',
  description:
    'A full waiting-room loop for your office: a branded welcome with your QR code, the daily NeuroChiro episode, recipes, stretches, kids corner, tips, and the 33 chiropractic principles in everyday pictures. We ship the player box, you plug it in, and it updates itself.',
  alternates: { canonical: 'https://neurochiro.co/tv' },
  openGraph: {
    title: 'NeuroChiro TV',
    description: 'A full waiting-room loop for your chiropractic office. Reserve now, and your plan starts January 1, 2027. The first 50 offices lock in a founding price.',
    url: 'https://neurochiro.co/tv',
    images: [{ url: TV_HERO.src, width: 1280, height: 720 }],
  },
}

const STEPS = [
  { icon: Tv, title: 'Pick your plan', body: 'Basic or Custom, annual or monthly. Reserve today, and your plan starts January 1, 2027.' },
  { icon: Package, title: 'We ship the box', body: 'We ship your player box directly to your US office and send tracking when it ships. It is set up for you. No apps, no logins, nothing to configure.' },
  { icon: Plug, title: 'Plug in', body: "Plug it into your TV's HDMI port and connect to Wi-Fi. That is the whole setup." },
  { icon: RefreshCw, title: 'It runs itself', body: 'A full loop of about 5 to 9 minutes plays all day and keeps itself fresh. There is nothing to download or schedule.' },
]

const LINEUP = [
  'A branded welcome with your office name and your QR code',
  'The daily NeuroChiro episode, hosted by Neuro, a friendly cartoon nervous system',
  'Recipe of the week, with a QR code to take it home',
  'Stretch of the day, with a QR code for the full steps',
  "Kids' corner, a nervous system lesson for the whole family",
  'Sleep, screen time and stress tips',
  'Questions to ask your doctor',
  'The 33 chiropractic principles, each explained with one everyday picture (a GPS, a pinched straw, a pebble in your shoe)',
  'Patient QR codes: find a doctor for family in another city, and share with a friend',
]

const CUSTOM_EXTRAS = [
  'Your logo, colors and photos',
  'Your socials, each with its own QR code',
  'A Google review QR code',
  'Office hours and a booking QR code',
  'Meet the team slides and a new patient offer',
  'A fresh office news slide every month',
]

const RECEIPTS = [
  { icon: QrCode, title: 'QR codes that are yours', body: 'Every office gets its own codes, so a scan is a scan for your practice. NeuroChiro members send patients to their NeuroChiro profile. Offices that are not members send them to their own website or booking link.' },
  { icon: MessageSquare, title: 'A note goes straight to you', body: 'Members get a closing slide where patients can send the office a quick note. It arrives in your NeuroChiro inbox like any other patient request.' },
  { icon: BarChart3, title: 'Numbers you can see', body: 'Scan counts live in your member portal, and a short report lands in your inbox each month. We count scans, not people. We never show you who scanned unless they write to you.' },
]

function buildFaq(prepay: boolean) {
  const f = TV_PRICES
  const items: { q: string; a: string }[] = [
    {
      q: 'When does NeuroChiro TV launch?',
      a: prepay
        ? `${TV_LAUNCH_LABEL}. You can reserve your spot today. Your plan starts ${TV_PLAN_START_LABEL}. We ship your player box directly to your US office and send tracking when it ships.`
        : `It launched on ${TV_LAUNCH_LABEL}. Pick a plan below. We ship your player box directly to your US office and send tracking when it ships.`,
    },
    {
      q: 'What do I pay when I reserve?',
      a: `Today you pay the one-time setup or build fee plus your first billing period, and your plan starts ${TV_PLAN_START_LABEL}. Annual covers January 1, 2027 to January 1, 2028, and your next charge is January 1, 2028. Monthly covers January 2027, and your next charge is February 1, 2027. Nothing is charged for December. Cancel before ${TV_PLAN_START_LABEL} for a full refund, including the one-time fee.`,
    },
    {
      q: 'What do I need?',
      a: "A TV with an HDMI port and Wi-Fi in your office. That's it. We send the player box, the power cable and a short HDMI cable.",
    },
    {
      q: 'What plays on the screen?',
      a: 'A full loop of about 5 to 9 minutes: a branded welcome with your QR code, the daily NeuroChiro episode, recipe of the week, stretch of the day, kids\' corner, sleep, screen time and stress tips, questions to ask your doctor, the 33 chiropractic principles explained in everyday pictures, and patient QR codes. It plays all day and updates itself.',
    },
    {
      q: 'What are the 33 principles?',
      a: 'Chiropractic is built on 33 principles first written down in 1927. We turn each one into a short piece built around one everyday picture, like a GPS with a closed road or a pebble in your shoe, so patients get the idea in plain language. They are presented as chiropractic philosophy, not as medical claims.',
    },
    {
      q: 'What does a patient see?',
      a: 'Short, animated pieces written for a waiting room: plain language, big text you can read from across the room, quizzes, recipes and stretches, and QR codes for your office. Nothing promises results.',
    },
    {
      q: 'How do the QR codes work?',
      a: 'Your office gets its own QR codes. For NeuroChiro members, a patient who scans lands on your NeuroChiro profile, or on a short form to send your office a note. For offices that are not members, your codes go to your own website or booking link instead. Either way we count scans per office and show you the totals. We do not see or share who scanned unless they send you a note.',
    },
    {
      q: "What's the difference between Basic and Custom?",
      a: 'Basic is the NeuroChiro loop with your practice name and your QR codes. Custom is your own branded loop: your logo, colors and photos, your socials, a Google review QR code, your hours and booking, meet the team slides, a new patient offer, and a fresh office news slide every month.',
    },
    {
      q: 'How do changes work on Custom?',
      a: 'You get one round of changes each month. Send them by the 20th and they go live on the 1st.',
    },
    {
      q: 'Can I put a promo or event on the screen?',
      a: 'Yes. Custom includes one request a month, like an event, a new service or an office news update, from your personal request link. Dated promos need 5 business days, can run up to 60 days, and come off the screen on their end date. On Basic, send the idea and we will reply with options.',
    },
    {
      q: 'What is the founding offer?',
      a: `The first ${TV_FOUNDING_CAP} offices lock in the founding price, whether or not they are NeuroChiro members. Basic and Custom count together, and members and non-members count together. Members pay Basic ${dollars(f.monthly.founding.branded)}/mo or ${dollars(f.annual.founding.branded)}/yr and Custom ${dollars(f.monthly.founding.custom)}/mo or ${dollars(f.annual.founding.custom)}/yr. Non-members pay Basic ${dollars(f.monthly.nonmemberFounding.branded)}/mo or ${dollars(f.annual.nonmemberFounding.branded)}/yr and Custom ${dollars(f.monthly.nonmemberFounding.custom)}/mo or ${dollars(f.annual.nonmemberFounding.custom)}/yr. Your founding price is kept for as long as your plan stays active. The offer closes at ${TV_FOUNDING_CAP} offices or on ${TV_FOUNDING_CLOSES_LABEL}, whichever comes first. After that, members pay ${dollars(f.monthly.member.branded)}/mo or ${dollars(f.annual.member.branded)}/yr for Basic and ${dollars(f.monthly.member.custom)}/mo or ${dollars(f.annual.member.custom)}/yr for Custom, and non-members pay ${dollars(f.monthly.nonmember.branded)}/mo or ${dollars(f.annual.nonmember.branded)}/yr for Basic and ${dollars(f.monthly.nonmember.custom)}/mo or ${dollars(f.annual.nonmember.custom)}/yr for Custom.`,
    },
    {
      q: 'Can I pay for the whole year at once?',
      a: `Yes. Choose Annual on the plans and you pay once a year for 10 months of service, which is 2 months free. The one-time setup or build fee is added to the same checkout, so you pay everything in one step. For example, a member in the founding group pays ${dollars(f.annual.founding.branded)} for the year plus the ${dollars(f.oneTime.branded.member)} setup fee, ${dollars(f.annual.founding.branded + f.oneTime.branded.member)} today, for Basic.`,
    },
    {
      q: 'Do I have to be a NeuroChiro member?',
      a: `No. Any chiropractor can sign up. Members pay less. After the founding offices, Basic is ${dollars(f.monthly.member.branded)}/mo for members and ${dollars(f.monthly.nonmember.branded)}/mo for non-members, and Custom is ${dollars(f.monthly.member.custom)}/mo for members and ${dollars(f.monthly.nonmember.custom)}/mo for non-members. ${TV_SWITCH_COPY}`,
    },
    {
      q: 'What is the one-time fee?',
      a: `Every plan has a one-time fee, charged at checkout with your first month or year. Basic has a setup fee of ${dollars(f.oneTime.branded.member)} for members and ${dollars(f.oneTime.branded.nonmember)} for non-members. Custom has a build fee of ${dollars(f.oneTime.custom.member)} for members and ${dollars(f.oneTime.custom.nonmember)} for non-members. Each extra TV has an additional ${dollars(f.extraScreenSetup)} one-time setup fee. It covers your player box, shipping and getting your screen set up.`,
    },
    {
      q: 'I have more than one TV.',
      a: `Add them at checkout. Each extra TV in the same office is ${dollars(f.extraScreenMonthly)}/mo or ${dollars(f.extraScreenAnnual)}/yr and ships with its own player box. Each extra TV has an additional ${dollars(f.extraScreenSetup)} one-time setup fee.`,
    },
    {
      q: 'Is the content safe to show patients?',
      a: 'Yes. Everything is written for a waiting room: plain language, real sources for every number, and nothing that promises results. It helps patients understand their nervous system and start better conversations with you.',
    },
    {
      q: 'Can I cancel?',
      a: `${prepay ? `Yes. Before ${TV_PLAN_START_LABEL}, cancel from the billing link in your welcome email (/tv/manage) and you get a full refund of everything you paid, including the one-time fee. After that, you` : 'Yes, any time, yourself. You'} can open the billing link in your welcome email (/tv/manage), or the NeuroChiro TV page in your member portal, and choose Cancel. Monthly plans have no long-term commitment and run through the month you paid for. Annual plans do not renew if you cancel, and the TV stays on through the year you already paid for. ${prepay ? `Once your plan starts on ${TV_PLAN_START_LABEL}, the one-time setup or build fee is not refunded.` : 'The one-time setup or build fee is not refunded.'}`,
    },
  ]
  return items
}

export default async function NeuroChiroTvPage() {
  const viewer = await tvViewer()
  const testimonials = visibleTestimonials()
  const founding = await currentFoundingState()
  const checkoutOpen = checkoutIsOpen()
  const prepay = isPrepayPeriod()
  const faq = buildFaq(prepay)
  return (
    <div className="min-h-dvh bg-neuro-cream">
      <main data-nc-tv="ready">
        <section className="bg-neuro-navy pb-16 pt-28 text-white md:pb-24 md:pt-32">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-2">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-neuro-orange">{prepay ? `Reserve now. Plans start ${TV_PLAN_START_LABEL}` : `Live since ${TV_LAUNCH_LABEL}`}</p>
              <h1 className="mt-3 text-4xl font-black leading-tight text-white md:text-6xl">NeuroChiro TV</h1>
              <p className="mt-4 text-xl font-bold text-white/90 md:text-2xl">A full loop for your waiting-room TV, on its own.</p>
              <p className="mt-4 text-base text-white/75">
                A branded welcome with your QR code, the daily NeuroChiro episode, recipes, stretches, kids&apos; corner, tips, and the 33 chiropractic principles in everyday pictures. We ship the player box, you plug it in, and it updates itself.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#pricing" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink">
                  {prepay ? 'Reserve your spot' : 'See plans'}
                </a>
                <a href="#preview" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-6 text-base font-bold text-white hover:bg-white/10">
                  Watch a preview
                </a>
              </div>
              <p className="mt-4 text-sm text-white/60">
                {foundingCounterCopy(founding)}. Founding price from {dollars(TV_PRICES.monthly.founding.branded)}/mo for members and {dollars(TV_PRICES.monthly.nonmemberFounding.branded)}/mo for non-members, for the first {TV_FOUNDING_CAP} offices. Open to every chiropractor.
                {prepay ? ` Pay today, your plan starts ${TV_PLAN_START_LABEL}, and you get a full refund if you cancel before then.` : ''}
              </p>
            </div>
            <div className="relative">
              <div className="rounded-[28px] bg-black p-3 shadow-2xl ring-1 ring-white/10 md:p-4">
                <div className="overflow-hidden rounded-2xl">
                  <Image src={TV_HERO.src} alt={TV_HERO.alt} width={1280} height={720} priority className="h-auto w-full" />
                </div>
              </div>
              <div className="mx-auto h-6 w-24 bg-gradient-to-b from-black to-neuro-navy" aria-hidden />
              <div className="mx-auto h-2 w-48 rounded-full bg-black/60" aria-hidden />
            </div>
          </div>
        </section>

        <section id="preview" aria-labelledby="preview-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16 md:py-20">
          <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Examples</p>
          <h2 id="preview-title" className="mt-2 text-3xl font-black text-neuro-navy md:text-4xl">See what your patients see</h2>
          <p className="mt-3 max-w-3xl text-gray-600">Two kinds of loop. Basic is a clean, generic waiting-room channel. Custom is that loop built around one office.</p>

          <div id="basic-example" className="mt-10">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Basic</p>
            <h3 className="mt-2 text-2xl font-black text-neuro-navy">A clean waiting-room loop</h3>
            <p className="mt-2 max-w-3xl text-gray-600">A generic office welcome with a practice QR code, the daily NeuroChiro episode with Neuro, a stretch, a quiz, and a principle in everyday pictures. No custom office branding.</p>
            <div className="mt-6 overflow-hidden rounded-3xl bg-black shadow-xl ring-1 ring-neuro-navy/10" data-tv-demo="basic">
              {BASIC_DEMO.src ? (
                <video controls playsInline preload="none" poster={BASIC_DEMO.poster} className="aspect-video w-full" aria-label="A short preview of a Basic NeuroChiro TV loop">
                  <source src={BASIC_DEMO.src} type="video/mp4" />
                  Your browser cannot play this video.
                </video>
              ) : null}
            </div>
            <p className="mt-3 text-sm text-gray-600">{BASIC_DEMO.caption}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BASIC_SLIDES.map((slide) => (
                <figure key={slide.src} className="overflow-hidden rounded-2xl bg-neuro-navy shadow-sm ring-1 ring-neuro-navy/10">
                  <Image src={slide.src} alt={slide.alt} width={1280} height={720} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-auto w-full" />
                </figure>
              ))}
            </div>
          </div>

          <div id="custom-example" className="mt-16">
            <p className="text-xs font-black uppercase tracking-widest text-neuro-orange-ink">Custom</p>
            <h3 className="mt-2 text-2xl font-black text-neuro-navy">Built around one office</h3>
            <p className="mt-2 max-w-3xl text-gray-600">{CUSTOM_EXAMPLE_COPY}</p>
            {CUSTOM_DEMO.src ? (
              <>
                <div className="mt-6 overflow-hidden rounded-3xl bg-black shadow-xl ring-1 ring-neuro-navy/10" data-tv-demo="custom">
                  <video controls playsInline preload="none" poster={CUSTOM_DEMO.poster} className="aspect-video w-full" aria-label="A short preview of a Custom NeuroChiro TV loop">
                    <source src={CUSTOM_DEMO.src} type="video/mp4" />
                    Your browser cannot play this video.
                  </video>
                </div>
                <p className="mt-3 text-sm text-gray-600">{CUSTOM_DEMO.caption}</p>
              </>
            ) : (
              <p className="mt-3 text-sm text-gray-600">{CUSTOM_DEMO.caption}</p>
            )}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CUSTOM_SLIDES.map((slide) => (
                <figure key={slide.src} className="overflow-hidden rounded-2xl bg-neuro-navy shadow-sm ring-1 ring-neuro-navy/10">
                  <Image src={slide.src} alt={slide.alt} width={1280} height={720} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-auto w-full" />
                </figure>
              ))}
            </div>
            {SHOW_BURD_BRANDING ? (
              <p className="mt-4 text-xs text-gray-500">Shown with permission pending from the office. The Foundry name and logo can be turned off on this page before launch.</p>
            ) : null}
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-xl font-black text-neuro-navy">What plays on every screen</h3>
              <ul className="mt-4 grid gap-2 text-sm text-gray-700">
                {LINEUP.map((item) => (
                  <li key={item} className="flex gap-2"><span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-neuro-orange" aria-hidden />{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-white p-6 ring-1 ring-neuro-navy/10">
              <p className="font-black text-neuro-navy">Custom adds your own touch</p>
              <ul className="mt-2 grid gap-1 text-sm text-gray-600">
                {CUSTOM_EXTRAS.map((item) => (
                  <li key={item} className="flex gap-2"><span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-neuro-orange" aria-hidden />{item}</li>
                ))}
              </ul>
              <p className="mt-4 font-black text-neuro-navy">Written for a waiting room</p>
              <p className="mt-2 text-sm text-gray-600">
                Plain language, real sources for every number, and nothing that promises results. Patients learn how their nervous system works and start better conversations with you.
              </p>
            </div>
          </div>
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
              : 'Open to every chiropractor. NeuroChiro members pay less: pick NeuroChiro member below to see member prices.'}
          </p>
          <div className="mt-8">
            <TvPricing initialAudience={viewer.audience} signedIn={viewer.signedIn} founding={founding} checkoutOpen={checkoutOpen} prepay={prepay} />
          </div>
          <div className="mt-10 grid gap-4 text-sm text-gray-700 md:grid-cols-3">
            <div className="rounded-2xl bg-white p-5 ring-1 ring-neuro-navy/10">
              <p className="font-black text-neuro-navy">One-time fee</p>
              <p className="mt-1">Charged at checkout with your first month or year{prepay ? `, and refunded in full if you cancel before ${TV_PLAN_START_LABEL}` : ''}. Basic setup is {dollars(TV_PRICES.oneTime.branded.member)} for members, {dollars(TV_PRICES.oneTime.branded.nonmember)} for non-members. Custom build is {dollars(TV_PRICES.oneTime.custom.member)} for members, {dollars(TV_PRICES.oneTime.custom.nonmember)} for non-members. Each extra TV has an additional {dollars(TV_PRICES.extraScreenSetup)} one-time setup fee.</p>
            </div>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-neuro-navy/10">
              <p className="font-black text-neuro-navy">Extra TVs</p>
              <p className="mt-1">{dollars(TV_PRICES.extraScreenMonthly)}/mo or {dollars(TV_PRICES.extraScreenAnnual)}/yr for each extra TV in the same office. It ships with its own player box. Each extra TV has an additional {dollars(TV_PRICES.extraScreenSetup)} one-time setup fee.</p>
            </div>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-neuro-navy/10">
              <p className="font-black text-neuro-navy">Join NeuroChiro later</p>
              <p className="mt-1">{TV_SWITCH_COPY}</p>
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
