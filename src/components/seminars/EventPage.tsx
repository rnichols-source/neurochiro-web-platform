import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, Check, Clock, GraduationCap, MapPin, Mic, Ticket, Users } from "lucide-react";
import type { SeminarRecord } from "@/lib/seminars/types";
import type { SeminarTierId } from "@/config/seminars";
import { displayVenueName, formatDateRange, formatSeminarAddress, formatSeminarLocation, priceLabel, seatsLeftLabel } from "@/lib/seminars/format";
import { normalizeAgenda } from "@/lib/seminars/agenda";
import { resolveSeminarCoordinates } from "@/lib/seminars/geo";
import { googleCalendarUrl } from "@/lib/seminars/ics";
import { tierBadge } from "@/lib/seminars/promotion";
import { seminarGalleryUrls, seminarHostLogoUrl } from "@/lib/seminars/media";
import { SeminarCard } from "@/components/seminars/SeminarCard";
import { SeminarImage } from "@/components/seminars/SeminarImage";
import { TierBadge } from "@/components/seminars/TierBadge";
import { ShareBar } from "@/app/(public)/seminars/[slug]/share-bar";
import { StickyRegister } from "@/app/(public)/seminars/[slug]/sticky-cta";
import { CountdownChip } from "@/app/(public)/seminars/[slug]/countdown-chip";

export type EventSpeaker = { name: string; title?: string | null; photoUrl?: string | null; bio?: string | null; href?: string | null };
export type EventHighlight = { title: string; body: string };

export type EventPageProps = {
  seminar: SeminarRecord;
  tierId: SeminarTierId | null;
  registerHref: string;
  hostName: string | null;
  hostHref?: string | null;
  hostBio?: string | null;
  hostMeta?: string | null;
  speakers: EventSpeaker[];
  outcomes: string[];
  highlights?: EventHighlight[];
  audiences?: string[];
  agendaNote?: string | null;
  related?: SeminarRecord[];
  heroFit?: "cover" | "contain";
  calendarIcsHref?: string | null;
  shareUrl: string;
  /** Real interest number (tracked Register clicks plus reminders). Shown only when it is meaningful. */
  interestCount?: number | null;
  memberNote?: ReactNode;
  ticketsExtra?: ReactNode;
  afterContent?: ReactNode;
  banner?: ReactNode;
  canceled?: boolean;
  /** Sample listing: no registering, an "Example listing" badge, and CTAs point to the host page. */
  example?: boolean;
  /** Admin draft preview: same layout, but Register does not navigate and is not tracked. */
  preview?: boolean;
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32">
      <h2 className="text-2xl font-black tracking-tight text-neuro-navy">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function initials(name: string): string {
  return name.replace(/^dr\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function EventPage(props: EventPageProps) {
  const { seminar } = props;
  const when = formatDateRange(seminar.startDate, seminar.endDate, seminar.timeZone, seminar.dates);
  const place = formatSeminarLocation(seminar);
  const price = priceLabel({ price: seminar.price, priceFrom: seminar.priceFrom, currency: seminar.currency, country: seminar.countryCode });
  const seats = seatsLeftLabel(seminar.capacity, seminar.seatsSold);
  const venueLabel = displayVenueName(seminar.venueName, seminar.city);
  const venueKnown = venueLabel !== "Venue TBA";
  const mapQuery = venueKnown ? formatSeminarAddress(seminar) : place;
  const coords = resolveSeminarCoordinates(seminar);
  const staticKey = process.env.GOOGLE_MAPS_STATIC_KEY;
  const staticMap = staticKey && coords
    ? `https://maps.googleapis.com/maps/api/staticmap?center=${coords.lat},${coords.lng}&zoom=12&size=640x320&scale=2&markers=color:0xD66829|${coords.lat},${coords.lng}&key=${staticKey}`
    : null;
  const fallbackMap = !staticMap && coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.08}%2C${coords.lat - 0.05}%2C${coords.lng + 0.08}%2C${coords.lat + 0.05}&layer=mapnik&marker=${coords.lat}%2C${coords.lng}`
    : null;
  const agenda = normalizeAgenda(seminar.schedule);
  const calendar = googleCalendarUrl(seminar);
  const badge = tierBadge(props.tierId, { upcoming: seminar.upcoming });
  const example = Boolean(props.example);
  const preview = Boolean(props.preview);
  const gallery = seminarGalleryUrls(seminar);
  const hostLogoUrl = seminarHostLogoUrl(seminar);
  const canRegister = !example && !preview && seminar.upcoming && Boolean(seminar.registrationLink);
  const showPreviewRegister = preview && seminar.upcoming && Boolean(seminar.registrationLink);
  const startIso = seminar.startDate ? `${seminar.startDate}T09:00:00` : null;
  const showInterest = typeof props.interestCount === "number" && props.interestCount >= 5;

  const nav = [
    seminar.description ? ["about", "About"] : null,
    gallery.length ? ["gallery", "Gallery"] : null,
    props.outcomes.length ? ["learn", "What you'll learn"] : null,
    agenda.length || props.agendaNote ? ["agenda", "Agenda"] : null,
    props.speakers.length ? ["speakers", "Speakers"] : null,
    props.hostName ? ["host", "Host"] : null,
    seminar.format !== "virtual" && (seminar.city || seminar.venueName) ? ["location", "Location"] : null,
    ["tickets", "Tickets"],
  ].filter(Boolean) as [string, string][];

  const facts: { icon: ReactNode; label: string; value: string }[] = [
    { icon: <CalendarDays className="h-5 w-5" aria-hidden />, label: "Dates", value: when || "Dates to be announced" },
    { icon: <MapPin className="h-5 w-5" aria-hidden />, label: "Venue", value: seminar.format === "virtual" ? "Online" : venueKnown ? venueLabel : "Venue to be announced" },
    { icon: <Users className="h-5 w-5" aria-hidden />, label: "City", value: place || "To be announced" },
    { icon: <Mic className="h-5 w-5" aria-hidden />, label: "Host", value: props.hostName || "NeuroChiro" },
  ];

  const ticketCard = (
    <div id="tickets" className="scroll-mt-32 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
      <p className="text-xs font-black uppercase tracking-widest text-gray-500">{seminar.upcoming ? "Registration" : "This event has ended"}</p>
      <p className="mt-2 text-3xl font-black text-neuro-navy">{price}</p>
      {seminar.priceNote ? <p className="mt-2 text-sm text-gray-600">{seminar.priceNote}</p> : null}
      {seats ? <p className="mt-3 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">{seats}</p> : null}
      {canRegister ? (
        <a
          href={props.registerHref}
          data-track="seminar_register"
          data-seminar={seminar.slug}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-neuro-orange-ink px-5 text-base font-black text-white shadow-lg shadow-neuro-orange-ink/20 transition hover:brightness-110"
        >
          <Ticket className="h-5 w-5" aria-hidden /> Register
        </a>
      ) : null}
      {canRegister ? <p className="mt-2 text-center text-xs text-gray-500">Opens the host&apos;s registration page. NeuroChiro tracks the click for the host&apos;s report.</p> : null}
      {showPreviewRegister ? (
        <>
          <button type="button" disabled aria-disabled="true" data-preview-register className="mt-5 flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl bg-neuro-orange-ink/70 px-5 text-base font-black text-white">
            <Ticket className="h-5 w-5" aria-hidden /> Register
          </button>
          <p className="mt-2 text-center text-xs text-gray-500">Admin preview. This button does not open registration and is not counted.</p>
        </>
      ) : null}
      {example ? (
        <>
          <button type="button" disabled aria-disabled="true" data-example-register className="mt-5 flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl bg-neuro-orange-ink/40 px-5 text-base font-black text-white">
            <Ticket className="h-5 w-5" aria-hidden /> Register
          </button>
          <p className="mt-2 text-center text-xs text-gray-500">Example listing. Nothing can be bought or registered here. On a real listing this button opens the host&apos;s registration page, and NeuroChiro counts every click for the host&apos;s report.</p>
          <Link href="/seminars/host" className="mt-4 flex min-h-11 w-full items-center justify-center rounded-2xl border border-neuro-navy/15 px-5 text-sm font-black text-neuro-navy hover:bg-neuro-cream">Host a seminar like this</Link>
        </>
      ) : null}
      {showInterest ? <p className="mt-4 rounded-2xl bg-neuro-cream px-4 py-3 text-sm font-bold text-neuro-navy">{props.interestCount} people have clicked Register or saved a reminder</p> : null}
      {props.memberNote ? <div className="mt-4 text-sm text-gray-600">{props.memberNote}</div> : null}
      {!example && seminar.upcoming && (calendar || props.calendarIcsHref) ? (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-black/5 pt-4 text-sm font-bold">
          {calendar ? <a href={calendar} className="inline-flex min-h-11 items-center rounded-xl border border-black/10 px-3 text-neuro-navy">Google Calendar</a> : null}
          {props.calendarIcsHref ? <a href={props.calendarIcsHref} className="inline-flex min-h-11 items-center rounded-xl border border-black/10 px-3 text-neuro-navy">Apple or Outlook</a> : null}
        </div>
      ) : null}
      {props.ticketsExtra ? <div className="mt-5 border-t border-black/5 pt-4">{props.ticketsExtra}</div> : null}
    </div>
  );

  return (
    <main data-nc-seminars="ready" data-event-page className="min-h-dvh bg-neuro-cream pb-28">
      <section className="relative overflow-hidden bg-neuro-navy text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-neuro-orange-ink/20 blur-3xl" aria-hidden />
        <div className={`relative mx-auto grid max-w-6xl gap-8 px-5 pb-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center ${preview ? "pt-48 lg:pt-44" : "pt-24 lg:pt-28"}`}>
          <div>
            {props.banner}
            <p className="text-sm font-bold text-white/70"><Link href="/seminars" className="hover:text-white">Seminars</Link>{place ? ` / ${place}` : ""}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {example ? <span data-example-badge className="inline-flex items-center rounded-full bg-amber-300 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-neuro-navy">Example listing</span> : null}
              {badge ? <TierBadge label={badge.label} tier={badge.tier} /> : null}
              {seminar.ceHours ? <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">{seminar.ceHours} CE hours</span> : null}
              {!seminar.upcoming ? <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">Past event</span> : null}
            </div>
            <h1 className="mt-4 text-4xl font-black leading-[1.05] tracking-tight text-white md:text-6xl">{seminar.title}</h1>
            {seminar.tagline ? <p className="mt-3 text-lg font-semibold text-white/80 md:text-xl">{seminar.tagline}</p> : null}
            <dl className="mt-6 grid grid-cols-2 gap-3">
              {facts.map((fact) => (
                <div key={fact.label} className="flex min-w-0 items-start gap-2 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10 sm:gap-3">
                  <span className="mt-0.5 text-neuro-orange">{fact.icon}</span>
                  <div>
                    <dt className="text-[11px] font-black uppercase tracking-widest text-white/60">{fact.label}</dt>
                    <dd className="break-words text-sm font-bold text-white sm:text-base">{fact.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {canRegister ? (
                <a id="hero-register" href={props.registerHref} data-track="seminar_register" data-seminar={seminar.slug} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-neuro-orange-ink px-6 text-base font-black text-white shadow-lg shadow-black/20 transition hover:brightness-110">
                  <Ticket className="h-5 w-5" aria-hidden /> Register · {price}
                </a>
              ) : null}
              {example ? (
                <Link id="hero-register" href="/seminars/host" className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-neuro-orange-ink px-6 text-base font-black text-white shadow-lg shadow-black/20 transition hover:brightness-110">
                  Host a seminar like this
                </Link>
              ) : null}
              {showPreviewRegister ? (
                <button type="button" id="hero-register" disabled aria-disabled="true" data-preview-register className="inline-flex min-h-12 cursor-not-allowed items-center gap-2 rounded-2xl bg-neuro-orange-ink/70 px-6 text-base font-black text-white">
                  <Ticket className="h-5 w-5" aria-hidden /> Register · {price}
                </button>
              ) : null}
              {example || preview ? null : <ShareBar title={seminar.title} url={props.shareUrl} />}
              {seminar.upcoming && startIso && !example ? <CountdownChip target={startIso} label="Starts in" /> : null}
            </div>
            {props.canceled ? <p className="mt-4 text-sm text-white/80">Checkout was canceled. Your seat was not reserved.</p> : null}
          </div>
          <div className={`relative aspect-[4/3] overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/10 ${props.heroFit === "contain" ? "bg-white" : "bg-neuro-navy"}`}>
            {props.heroFit === "contain" && seminar.heroImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={seminar.heroImageUrl} alt={seminar.title} className="h-full w-full object-contain p-6" />
            ) : (
              <SeminarImage src={seminar.heroImageUrl} alt="" priority />
            )}
          </div>
        </div>
      </section>

      <nav aria-label="On this page" className="sticky top-16 z-30 border-b border-black/5 bg-neuro-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 py-2">
          {nav.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 text-sm font-bold text-neuro-navy hover:bg-white">{label}</a>
          ))}
        </div>
      </nav>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-12">
          {seminar.description ? (
            <Section id="about" title="About this event">
              <p className="whitespace-pre-wrap text-lg leading-relaxed text-gray-700">{seminar.description}</p>
              {props.audiences?.length ? (
                <ul className="mt-5 flex flex-wrap gap-2">
                  {props.audiences.map((item) => <li key={item} className="rounded-full bg-white px-3 py-2 text-sm font-bold text-neuro-navy ring-1 ring-black/5">{item}</li>)}
                </ul>
              ) : null}
            </Section>
          ) : null}

          {gallery.length > 0 ? (
            <Section id="gallery" title="Gallery">
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.map((src) => (
                  <li key={src} className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="aspect-[4/3] w-full object-cover" />
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {props.outcomes.length > 0 ? (
            <Section id="learn" title="What you'll learn">
              <ul className="grid gap-3 sm:grid-cols-2">
                {props.outcomes.map((item) => (
                  <li key={item} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neuro-orange-ink text-white"><Check className="h-4 w-4" aria-hidden /></span>
                    <span className="text-gray-800">{item}</span>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {props.highlights?.length ? (
            <section className="grid gap-3 sm:grid-cols-3">
              {props.highlights.map((item) => (
                <div key={item.title} className="rounded-3xl bg-neuro-navy p-5 text-white">
                  <p className="font-black text-white">{item.title}</p>
                  <p className="mt-2 text-sm text-white/75">{item.body}</p>
                </div>
              ))}
            </section>
          ) : null}

          {agenda.length > 0 || props.agendaNote ? (
            <Section id="agenda" title="Agenda">
              {agenda.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2">
                  {agenda.map((day) => (
                    <div key={day.label} className="rounded-3xl bg-white p-5 ring-1 ring-black/5">
                      <h3 className="text-sm font-black uppercase tracking-widest text-neuro-orange-ink">{day.label}</h3>
                      <ol className="mt-4 space-y-4 border-l-2 border-neuro-orange/30 pl-4">
                        {day.items.map((item) => (
                          <li key={`${day.label}-${item.time}-${item.title}`}>
                            {item.time ? <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-neuro-orange-ink"><Clock className="h-3.5 w-3.5" aria-hidden />{item.time}</p> : null}
                            <p className="font-black text-neuro-navy">{item.title}</p>
                            {item.description ? <p className="mt-1 text-sm text-gray-600">{item.description}</p> : null}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              ) : null}
              {props.agendaNote ? <p className="mt-4 rounded-2xl bg-white p-4 text-sm font-bold text-neuro-navy ring-1 ring-black/5">{props.agendaNote}</p> : null}
            </Section>
          ) : null}

          {props.speakers.length > 0 ? (
            <Section id="speakers" title="Speakers">
              <ul className="grid gap-4 sm:grid-cols-2">
                {props.speakers.map((speaker) => {
                  const body = (
                    <div className="flex h-full gap-4 rounded-3xl bg-white p-4 ring-1 ring-black/5">
                      {speaker.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={speaker.photoUrl} alt={speaker.name} className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
                      ) : (
                        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-neuro-navy text-xl font-black text-white">{initials(speaker.name)}</span>
                      )}
                      <div>
                        <p className="font-black text-neuro-navy">{speaker.name}</p>
                        {speaker.title ? <p className="text-sm font-semibold text-neuro-orange-ink">{speaker.title}</p> : null}
                        {speaker.bio ? <p className="mt-2 text-sm text-gray-600">{speaker.bio}</p> : null}
                      </div>
                    </div>
                  );
                  return <li key={speaker.name}>{speaker.href ? <Link href={speaker.href} className="block h-full">{body}</Link> : body}</li>;
                })}
              </ul>
            </Section>
          ) : null}

          {props.hostName ? (
            <Section id="host" title="Your host">
              <div className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
                <div className="flex items-center gap-4">
                  {hostLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={hostLogoUrl} alt="" className="h-16 w-16 shrink-0 rounded-2xl bg-neuro-cream object-contain p-1" />
                  ) : null}
                  <p className="text-xl font-black text-neuro-navy">{props.hostName}</p>
                </div>
                {props.hostMeta ? <p className="text-sm font-semibold text-gray-500">{props.hostMeta}</p> : null}
                {props.hostBio ? <p className="mt-3 leading-relaxed text-gray-700">{props.hostBio}</p> : null}
                {props.hostHref ? <Link href={props.hostHref} className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-neuro-orange-ink">View profile</Link> : null}
              </div>
            </Section>
          ) : null}

          {seminar.format !== "virtual" && (seminar.city || seminar.venueName) ? (
            <Section id="location" title="Location">
              <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {staticMap ? <img src={staticMap} alt={`Map of ${venueKnown ? venueLabel : seminar.city}`} className="w-full" /> : null}
                {fallbackMap ? <iframe title={`Map of ${seminar.city || "the venue"}`} src={fallbackMap} className="h-64 w-full border-0" loading="lazy" /> : null}
                <div className="p-5">
                  <p className="font-black text-neuro-navy">{venueKnown ? venueLabel : "Venue to be announced"}</p>
                  <p className="text-gray-600">{seminar.venueAddress || place}</p>
                  {mapQuery ? (
                    <p className="mt-3 flex flex-wrap gap-4 text-sm font-bold">
                      <a className="inline-flex min-h-11 items-center text-neuro-orange-ink" href={`https://maps.apple.com/?q=${encodeURIComponent(mapQuery)}`}>Apple Maps</a>
                      <a className="inline-flex min-h-11 items-center text-neuro-orange-ink" href={`https://maps.google.com/?q=${encodeURIComponent(mapQuery)}`}>Google Maps</a>
                    </p>
                  ) : null}
                  {typeof seminar.travelInfo === "string" && seminar.travelInfo ? <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{seminar.travelInfo}</p> : null}
                </div>
              </div>
            </Section>
          ) : null}

          {seminar.ceHours || seminar.ceNotes || seminar.ceStates?.length ? (
            <Section id="ce" title="CE credit">
              <div className="flex gap-3 rounded-3xl bg-white p-5 ring-1 ring-black/5">
                <GraduationCap className="h-6 w-6 shrink-0 text-neuro-orange-ink" aria-hidden />
                <div className="text-gray-700">
                  {seminar.ceHours ? <p className="font-black text-neuro-navy">{seminar.ceHours} hours{seminar.ceApprovingBody ? `, ${seminar.ceApprovingBody}` : ""}</p> : null}
                  {seminar.ceStates?.length ? <p className="text-sm">{seminar.ceStates.join(", ")}</p> : null}
                  {seminar.ceNotes ? <p className="mt-1 text-sm">{seminar.ceNotes}</p> : null}
                </div>
              </div>
            </Section>
          ) : null}

          {props.afterContent}

          {props.related?.length ? (
            <section>
              <h2 className="mb-4 text-2xl font-black text-neuro-navy">More seminars</h2>
              <div className="grid gap-4 sm:grid-cols-2">{props.related.map((item) => <SeminarCard key={item.id} seminar={item} />)}</div>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-32 lg:self-start">{ticketCard}</aside>
      </div>

      {canRegister ? <StickyRegister href={props.registerHref} price={price} label="Register" /> : null}
      {showPreviewRegister ? <StickyRegister href="#tickets" price={price} label="Preview" /> : null}
      {example ? <StickyRegister href="/seminars/host" price="Example listing" label="Host yours" /> : null}
    </main>
  );
}
