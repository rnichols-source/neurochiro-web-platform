import type { SeminarRecord } from "../types.ts";
import type { PromotionItemKey, PromotionStatus } from "../promotion.ts";

/**
 * PREVIEW FIXTURE. Not in the database and never shown on production.
 * Event facts come only from NeuroInfiniti's public pages, read Dec 8, 2026:
 *   https://neuroinfiniti.com/events
 *   https://balance.neuroinfiniti.com/bal2027-early-bird
 *   https://neuroinfiniti.com/about
 * Nothing here is invented. Sections with no source (CE hours, full agenda,
 * venue street address) are left empty on purpose.
 * The tier, promotion statuses, and report numbers are example data and are
 * labeled that way wherever they render.
 */

export const BALANCE_2027_SOURCES = [
  "https://neuroinfiniti.com/events",
  "https://balance.neuroinfiniti.com/bal2027-early-bird",
  "https://neuroinfiniti.com/about",
];

const REGISTER_URL = "https://balance.neuroinfiniti.com/bal2027-early-bird";
const CDN = "https://assets.cdn.filesafe.space/aEK3GKSb4Atu1NKm2JhH/media";

const raw: Record<string, unknown> = { listing_tier: "full_launch", preview_fixture: true };

export const balance2027: SeminarRecord = {
  id: "preview-balance-2027",
  slug: "balance-2027-jacksonville",
  title: "BALANCE 2027",
  tagline: "The NeuroInfiniti Live Training Experience",
  description:
    "BALANCE returns to Jacksonville for two days of nervous-system science, clinical communication, and the 4 Axis Framework. " +
    "BALANCE 2027 brings the faculty together, live and in person, for two full days on the nervous system: from the brainstem to the cortex to the cerebellum, grounded in what you can measure and apply in practice.",
  dates: "February 5-6, 2027",
  startDate: "2027-02-05",
  endDate: "2027-02-06",
  timeZone: "America/New_York",
  city: "Jacksonville",
  country: "United States",
  countryCode: "US",
  state: "FL",
  location: "Jacksonville, FL",
  venueName: "DoubleTree by Hilton",
  venueAddress: null,
  format: "in_person",
  registrationLink: REGISTER_URL,
  registrationMode: "external",
  price: 399,
  priceFrom: 399,
  currency: "USD",
  priceNote: "Early-bird doctor pass $399 (regular $599). Staff seats $99 each at checkout. Hotel room block available.",
  ceHours: null,
  topics: ["neurology"],
  imageUrl: `${CDN}/6ad910e089ad2537e4a390f4.png`,
  heroImageUrl: `${CDN}/6ad910e089ad2537e4a390f4.png`,
  schedule: null,
  speakers: null,
  faq: null,
  outcomes: null,
  whatsIncluded: null,
  hosts: [{ name: "NeuroInfiniti", slug: "" }],
  sponsors: null,
  refundPolicy: null,
  transferPolicy: null,
  travelInfo: null,
  ceApprovingBody: null,
  ceStates: null,
  ceNotes: null,
  audiences: null,
  capacity: null,
  seatsSold: 0,
  featured: true,
  featuredUntil: "2027-02-05T05:00:00.000Z",
  status: "published",
  approved: true,
  past: false,
  upcoming: true,
  hostId: null,
  instructorName: null,
  instructorBio: null,
  pageViews: 0,
  clicks: 0,
  latitude: 30.3322,
  longitude: -81.6557,
  hostDoctor: null,
  raw,
};

export const balance2027Content = {
  registerUrl: REGISTER_URL,
  hostName: "NeuroInfiniti",
  hostMeta: "Run by Infiniti Partners, Fernandina Beach, Florida",
  hostBio:
    "NeuroInfiniti is run by Infiniti Partners, a team that brings together clinical science, practitioner success, and business strategy to deliver on a single promise: better patients, better practices. " +
    "DeDe Van Riper, Owner and CEO, has spent over two decades alongside leaders in chiropractic and neurological health, helping bridge the gap between complex science and real-world patient care.",
  outcomes: [
    "Nervous system science from the brainstem to the cortex to the cerebellum, grounded in what you can measure in practice",
    "The Four Axis Framework, worked through live with the people who teach it",
    "Live NeuroInfiniti stress response interpretation",
    "Assessment, interpretation, and patient communication, two full days deep",
    "Clearer clinical communication with patients",
    "Real cases, with your own practice questions answered in the room",
  ],
  highlights: [
    { title: "Hands-on with the faculty", body: "Work through the Four Axis Framework live, with the people who teach it, and ask your real-practice questions in the room." },
    { title: "Two days, fully immersed", body: "No stopping and starting around patients. Two full days to go deep on assessment, interpretation, and patient communication." },
    { title: "The room of doctors", body: "Spend two days with practitioners doing neurologically based chiropractic. The conversations between sessions are half the value." },
  ],
  audiences: ["Chiropractors", "Practice staff (staff seats $99)"],
  agendaNote: "NeuroInfiniti says more faculty and the full two-day schedule will be announced soon. It will be added here once it is published.",
  speakers: [
    {
      name: "Dr. Richard Barwell, DC",
      title: "Founder and Chief Science Officer",
      photoUrl: `${CDN}/6ad39e37989628c77a41d416.png`,
      bio: "Developer of the NeuroInfiniti instrument. He built the first version to answer one question: does a chiropractic adjustment affect brainwaves? Twenty years of scans later, the Four Axis Framework emerged: Set Point, Reactivity, Recovery, Trainability.",
    },
    { name: "Dr. Laura Hanson", title: "DC, MS, QEEG-DL, D.I.C.C.P., NDT, BCN, CAS", photoUrl: `${CDN}/6a6bb244cdfcf04956cda204.jpg`, bio: null },
    { name: "Dr. Michael Longyear, DC, DACNB, CCS", title: "Neurological Specialist", photoUrl: `${CDN}/6a6bb2444cb07d8c3f0000bb.jpg`, bio: null },
    { name: "Dr. Dominic Fetterly", title: "B.S., D.C., D.A.C.N.B.", photoUrl: `${CDN}/6acd1b4d04f87896a9072b4f.jpeg`, bio: null },
  ],
};

/** EXAMPLE promotion state for the preview host view. */
export const balance2027PromotionExample: Partial<Record<PromotionItemKey, { status: PromotionStatus; detail?: string }>> = {
  event_page: { status: "live", detail: "Live on neurochiro.co/seminars" },
  tracked_link: { status: "live", detail: "Every Register click is counted" },
  story_roundup: { status: "live", detail: "In the weekly roundup every week until Feb 5" },
  ig_post_stories: { status: "scheduled", detail: "Post and 2 stories planned for Jan 15, 2027" },
  member_email_mention: { status: "scheduled", detail: "Planned for the Jan 22, 2027 member email" },
  reel: { status: "scheduled", detail: "Planned for Jan 8, 2027" },
  ig_live: { status: "pending", detail: "Pick a time with us for a 20 minute Live with DeDe or Dr. Barwell" },
  dedicated_email: { status: "scheduled", detail: "Planned for Jan 26, 2027" },
};

/** EXAMPLE report numbers. Shown only with an "Example data" label. */
export const balance2027ReportExample = {
  views: 1240,
  registerClicks: 86,
  rsvps: 31,
  clicksByState: [
    { state: "FL", clicks: 29 },
    { state: "GA", clicks: 14 },
    { state: "SC", clicks: 9 },
    { state: "NC", clicks: 8 },
    { state: "TX", clicks: 6 },
    { state: "AL", clicks: 5 },
  ],
};
