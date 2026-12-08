import type { SeminarRecord } from "../types.ts";

/**
 * SAMPLE LISTING. Not in the database, not a real event, and it cannot be
 * registered for. It exists so first-time visitors and prospective hosts can
 * see exactly what a live NeuroChiro seminar listing looks like.
 *
 * Every name, venue, and price here is made up for the sample and is labeled
 * "Example listing" wherever it renders. No statistics are shown on it.
 * The dates move forward automatically so the sample always looks upcoming.
 */

export const EXAMPLE_LISTING_SLUG = "example";
export const EXAMPLE_LISTING_PATH = "/seminars/example";

const DAY_MS = 86400000;

/** The first Saturday at least 10 weeks out, as YYYY-MM-DD, plus the Sunday after. */
export function exampleDates(now: number = Date.now()): { start: string; end: string } {
  const base = new Date(now + 70 * DAY_MS);
  const toSaturday = (6 - base.getUTCDay() + 7) % 7;
  const saturday = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + toSaturday, 12));
  const sunday = new Date(saturday.getTime() + DAY_MS);
  return { start: saturday.toISOString().slice(0, 10), end: sunday.toISOString().slice(0, 10) };
}

export function exampleListing(now: number = Date.now()): SeminarRecord {
  const { start, end } = exampleDates(now);
  return {
    id: "example-listing",
    slug: EXAMPLE_LISTING_SLUG,
    title: "The Nervous System Weekend",
    tagline: "A two day sample seminar for chiropractors and students",
    description:
      "This is a sample listing. It shows what a live seminar looks like on NeuroChiro, section by section. " +
      "A real listing opens with the host's own words: who the seminar is for, what attendees will be able to do on Monday morning, and why this weekend is worth the travel. " +
      "Everything on this page is filled in by the host and reviewed by our team before it goes live.",
    dates: null,
    startDate: start,
    endDate: end,
    timeZone: "America/New_York",
    city: "Nashville",
    country: "United States",
    countryCode: "US",
    state: "TN",
    location: "Nashville, TN",
    venueName: "Example Conference Center",
    venueAddress: "123 Sample Street, Nashville, TN",
    format: "in_person",
    registrationLink: null,
    registrationMode: "external",
    price: 349,
    priceFrom: 349,
    currency: "USD",
    priceNote: "Sample price. Hosts set their own ticket prices, early-bird tiers, and member discounts.",
    ceHours: 12,
    topics: ["neurology", "adjusting", "communication"],
    imageUrl: "/seminars/example-hero.svg",
    heroImageUrl: "/seminars/example-hero.svg",
    schedule: [
      {
        day: "Saturday",
        items: [
          { time: "8:00 AM", title: "Check-in and coffee", description: "Pick up your badge and meet the other doctors in the room." },
          { time: "9:00 AM", title: "Session 1: A sample opening talk", description: "Hosts add a title and a one line description for every session." },
          { time: "12:00 PM", title: "Lunch and networking", description: "" },
          { time: "1:30 PM", title: "Session 2: A sample hands-on workshop", description: "Pair up and practice what you just learned." },
          { time: "4:30 PM", title: "Q and A with the faculty", description: "" },
        ],
      },
      {
        day: "Sunday",
        items: [
          { time: "9:00 AM", title: "Session 3: A sample case study session", description: "Real cases, real questions, answered in the room." },
          { time: "11:30 AM", title: "Session 4: A sample practice talk", description: "Bring it back to your own clinic." },
          { time: "1:00 PM", title: "Wrap-up and next steps", description: "" },
        ],
      },
    ],
    speakers: null,
    faq: [
      { question: "Is this a real seminar?", answer: "No. This is a sample listing that shows what hosts get. Nothing here can be bought or registered for." },
      { question: "Where do the answers on a real listing come from?", answer: "The host. Common questions like parking, meals, and refunds go here." },
    ],
    outcomes: null,
    whatsIncluded: null,
    hosts: [{ name: "Your Practice or Organization", slug: "" }],
    sponsors: null,
    refundPolicy: null,
    transferPolicy: null,
    travelInfo: "Hosts add hotel blocks, parking, and travel tips here.",
    ceApprovingBody: "Example approving body",
    ceStates: ["Example states"],
    ceNotes: "Hosts list CE hours, the approving body, and which states accept them.",
    audiences: null,
    capacity: null,
    seatsSold: 0,
    featured: true,
    featuredUntil: new Date(now + 30 * DAY_MS).toISOString(),
    status: "published",
    approved: true,
    past: false,
    upcoming: true,
    hostId: null,
    instructorName: null,
    instructorBio: null,
    pageViews: 0,
    clicks: 0,
    latitude: 36.1627,
    longitude: -86.7816,
    hostDoctor: null,
    raw: { listing_tier: "full_launch", example_listing: true },
  };
}

export const exampleContent = {
  hostName: "Your Practice or Organization",
  hostMeta: "Example host",
  hostBio:
    "This is where the host introduces themselves: who they are, what they teach, and why attendees should trust them with a weekend. " +
    "Verified hosts also link to their NeuroChiro profile.",
  outcomes: [
    "Name the main goal of each session in plain language",
    "List the skills an attendee can use in clinic on Monday",
    "Add the clinical frameworks the seminar teaches",
    "Say what is hands-on and what is lecture",
    "Show how patients benefit from what you teach",
    "Point attendees to resources they keep after the event",
  ],
  highlights: [
    { title: "Two days, fully immersed", body: "Hosts use these three cards for the main reasons to come." },
    { title: "Meet the faculty", body: "Every speaker gets a card and their own page on neurochiro.co." },
    { title: "The room of doctors", body: "Attendees see who else is going and how to get there." },
  ],
  audiences: ["Chiropractors", "Students", "Practice staff"],
  speakers: [
    { name: "Dr. Alex Sample, DC", title: "Lead speaker, example title", photoUrl: null, bio: "Each speaker gets a photo, a title, and a short bio. This is a sample, not a real person." },
    { name: "Dr. Jordan Example, DC", title: "Faculty, example title", photoUrl: null, bio: "Speakers can add credentials and a link to their own page." },
    { name: "Dr. Riley Placeholder", title: "Workshop lead, example title", photoUrl: null, bio: null },
    { name: "Dr. Casey Demo", title: "Panelist, example title", photoUrl: null, bio: null },
  ],
};
