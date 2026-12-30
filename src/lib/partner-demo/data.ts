import type { PartnerTierKind } from "@/lib/synapse/disclosure";
import { PARTNER_TIERS, partnerTierByKey, type PartnerTierKey } from "@/lib/partners/offer";
// Hardcoded example data for the partner sales walkthrough at /partners/demo.
// Every partner, doctor and number here is made up. Nothing reads or writes Supabase.
// Tier contents mirror /marketplace/pricing. Do not add deliverables that page does not promise.

export type DemoTierKey = PartnerTierKey;
export type DemoPageKey = "partner-page" | "discounts" | "portal" | "session" | "weekly-adjustment" | "report";

export type DemoPartner = {
  name: string;
  slug: string;
  initials: string;
  category: string;
  shortDescription: string;
  about: string;
  location: string;
  founded: string;
  perkTitle: string;
  perkDetail: string;
  perkValue: string;
  code: string;
  website: string;
  trackingLink: string;
  highlights: string[];
  products: { name: string; description: string; price: string }[];
  faq: { question: string; answer: string }[];
  article: { title: string; body: string; date: string };
  session: { title: string; host: string; hostTitle: string; when: string; length: string; outline: string[] };
  trial: { doctors: number; weeks: number; quotes: { doctor: string; city: string; text: string }[] };
  lane?: string;
};

export const HARBOR: DemoPartner = {
  name: "Harbor Notes",
  slug: "harbor-notes",
  initials: "HN",
  category: "Practice Software & EHR",
  shortDescription: "Simple visit notes for nervous system focused offices.",
  about:
    "Harbor Notes keeps visit notes short and readable for busy nervous system offices.\n\nThis is a made-up company for the NeuroChiro partner walkthrough.",
  location: "Madison, WI",
  founded: "2018",
  perkTitle: "Two months free on a first office plan",
  perkDetail: "Then member pricing for as long as you are a NeuroChiro member.",
  perkValue: "About $180 in value on a first plan",
  code: "NCNOTES2",
  website: "https://example.com/harbor-notes",
  trackingLink: "neurochiro.co/go/partner/harbor-notes",
  highlights: [
    "Notes built for short nervous system visits",
    "Works on a tablet in the treatment room",
    "Export a visit summary for the community member",
    "Support that answers doctor questions the same day",
  ],
  products: [
    { name: "Harbor Notes Solo", description: "Visit notes for a one-doctor office.", price: "Member price $49 / month" },
    { name: "Harbor Notes Team", description: "Shared notes for a small office team.", price: "Member price $89 / month" },
  ],
  faq: [
    { question: "Can I try it first?", answer: "Yes. Members get two months free on a first office plan." },
    { question: "Does it replace my current EHR?", answer: "It can sit beside your current notes, or stand alone for a small office." },
  ],
  article: {
    title: "Behind the product: how Harbor Notes keeps a visit short",
    date: "January 12, 2027",
    body: "A short look at how the note template is built for nervous system visits. Example article for the walkthrough.",
  },
  session: {
    title: "A shorter note for a nervous system visit",
    host: "Riley Chen",
    hostTitle: "Founder, Harbor Notes",
    when: "Thursday, January 21, 2027 at 12:00 PM ET",
    length: "15 to 30 minutes, live on Zoom (we hold 30 in case of questions), replay saved in the portal",
    outline: [
      "What a short visit note can still capture",
      "How to keep the community member in the conversation",
      "Exporting a summary the front desk can share",
      "Live questions from member doctors",
    ],
  },
  trial: {
    doctors: 8,
    weeks: 8,
    quotes: [
      { doctor: "Dr. Jamie Kessler", city: "Denver, CO", text: "The note is short enough that I finish it before the next visit." },
      { doctor: "Dr. Priya Shah", city: "Raleigh, NC", text: "The tablet view works in the treatment room." },
    ],
  },
};

export const SUMMIT: DemoPartner = {
  name: "Summit Supplements",
  slug: "summit-supplements",
  initials: "SS",
  category: "Professional Supplements",
  shortDescription: "Practitioner-grade supplements made for nervous system focused offices.",
  about:
    "Summit Supplements makes practitioner-grade formulas for chiropractic offices. Doctors order for the office, keep a small shelf for community members, and can set up home delivery so community members reorder without calling the front desk.\n\nThis is a made-up company for the NeuroChiro partner walkthrough.",
  location: "Boulder, CO",
  founded: "2014",
  perkTitle: "20% off your first office order, plus free shipping",
  perkDetail: "Then 10% off every reorder for as long as you are a NeuroChiro member.",
  perkValue: "About $240 in value on a typical first order",
  code: "NCMEMBER20",
  website: "https://example.com/summit-supplements",
  trackingLink: "neurochiro.co/go/partner/summit-supplements",
  highlights: [
    "Third-party tested, every batch",
    "Office pricing with no minimum order",
    "Community member home delivery with your office credited",
    "Clinical team that answers doctor questions",
  ],
  products: [
    { name: "Calm Magnesium", description: "Magnesium glycinate blend for evening routines.", price: "Office price $18" },
    { name: "Omega Focus", description: "High EPA fish oil, lemon flavor, 60 servings.", price: "Office price $24" },
    { name: "Kids Daily D3", description: "Liquid vitamin D3 drops for families.", price: "Office price $12" },
    { name: "Recovery Electrolytes", description: "Sugar free electrolyte mix for active community members.", price: "Office price $20" },
  ],
  faq: [
    { question: "Do community members order directly?", answer: "Yes. You can share your office link so community members order for home delivery and your office is credited." },
    { question: "Is there a minimum order?", answer: "No. Order what fits your shelf." },
    { question: "How does the member discount work?", answer: "Members reveal the code inside the NeuroChiro portal and use it at checkout." },
  ],
  article: {
    title: "Behind the product: how Calm Magnesium is made and tested",
    date: "January 12, 2027",
    body:
      "A short look at where our magnesium comes from, how every batch is tested, and what doctors told us during the NeuroChiro doctor-tested trial. Example article for the walkthrough.",
  },
  session: {
    title: "Building a supplement shelf your community members actually use",
    host: "Dana Park, ND",
    hostTitle: "Head of Clinical Education, Summit Supplements",
    when: "Thursday, January 21, 2027 at 12:00 PM ET",
    length: "15 to 30 minutes, live on Zoom (we hold 30 in case of questions), replay saved in the portal",
    outline: [
      "What a simple three product shelf looks like",
      "How to talk about supplements without overpromising",
      "Setting up home delivery so community members reorder on their own",
      "Live questions from member doctors",
    ],
  },
  trial: {
    doctors: 12,
    weeks: 8,
    quotes: [
      { doctor: "Dr. Jamie Kessler", city: "Denver, CO", text: "Community members actually reorder. Home delivery took the follow up off my front desk." },
      { doctor: "Dr. Priya Shah", city: "Raleigh, NC", text: "Clean labels and the team answered every question within a day." },
      { doctor: "Dr. Marcus Tate", city: "Tampa, FL", text: "Easy to stock, easy to explain. We kept it on the shelf after the trial." },
    ],
  },
};

export const NORTHLINE: DemoPartner = {
  name: "Northline Tables",
  slug: "northline-tables",
  initials: "NT",
  category: "Adjusting Tables",
  shortDescription: "Adjusting tables built for busy nervous system offices.",
  about:
    "Northline Tables builds adjusting tables for high volume offices, with white glove delivery and setup.\n\nThis is a made-up company for the NeuroChiro partner walkthrough.",
  location: "Grand Rapids, MI",
  founded: "2009",
  perkTitle: "$500 off any table, plus free delivery and setup",
  perkDetail: "Members also get a 60 day in-office trial on the first table.",
  perkValue: "About $1,100 in value per table",
  code: "NCTABLE500",
  website: "https://example.com/northline-tables",
  trackingLink: "neurochiro.co/go/partner/northline-tables",
  highlights: [
    "Built and serviced in the USA",
    "White glove delivery and setup",
    "Ten year frame warranty",
    "Financing for new offices",
  ],
  products: [
    { name: "Northline Flex", description: "Hi-lo table with drop pieces, ideal for family practice.", price: "Member price from $6,490" },
    { name: "Northline Studio", description: "Stationary table for tonal and upper cervical rooms.", price: "Member price from $3,290" },
  ],
  faq: [
    { question: "Can I try a table first?", answer: "Yes. Members get a 60 day in-office trial on the first table." },
    { question: "Is financing available?", answer: "Yes, with terms built for new offices." },
  ],
  article: {
    title: "Behind the product: inside the Northline build shop",
    date: "January 12, 2027",
    body: "A short look at how each table is built, tested and delivered. Example article for the walkthrough.",
  },
  session: {
    title: "Designing an adjusting room that flows",
    host: "Chris Holm",
    hostTitle: "Director of Office Design, Northline Tables",
    when: "Thursday, January 21, 2027 at 12:00 PM ET",
    length: "15 to 30 minutes, live on Zoom (we hold 30 in case of questions), replay saved in the portal",
    outline: [
      "Room layouts for one, two and three tables",
      "Matching table type to your technique",
      "What to budget for a new office",
      "Live questions from member doctors",
    ],
  },
  trial: {
    doctors: 6,
    weeks: 8,
    quotes: [
      { doctor: "Dr. Jamie Kessler", city: "Denver, CO", text: "Setup took an afternoon and the drops are smooth." },
      { doctor: "Dr. Priya Shah", city: "Raleigh, NC", text: "Our team noticed the height range right away." },
    ],
  },
  lane: "Adjusting tables",
};

export type DemoTier = {
  key: DemoTierKey;
  name: string;
  price: string;
  disclosure: PartnerTierKind;
  partner: DemoPartner;
  doctorTested: boolean;
  sessions: number;
  features: number;
  fullReports: boolean;
  revShare: boolean;
  laneLocked: boolean;
  includes: string[];
  pages: DemoPageKey[];
};

function demoPrice(key: DemoTierKey): string {
  const tier = partnerTierByKey(key);
  if (!tier) return "";
  if (tier.key === "category-owner") return `${tier.annualPrice} / year, paid annually`;
  return `${tier.monthlyPrice} / month, or ${tier.annualPrice} / year paid up front`;
}

function demoIncludes(key: DemoTierKey): string[] {
  const tier = partnerTierByKey(key);
  if (!tier) return [];
  return [...(tier.includesLead ? [tier.includesLead] : []), ...tier.includes];
}

export const DEMO_TIERS: DemoTier[] = [
  {
    key: "portal",
    name: "Portal Partner",
    price: demoPrice("portal"),
    disclosure: "partner",
    partner: HARBOR,
    doctorTested: false,
    sessions: 0,
    features: 0,
    fullReports: true,
    revShare: false,
    laneLocked: false,
    includes: demoIncludes("portal"),
    pages: ["partner-page", "discounts", "portal", "report"],
  },
  {
    key: "growth",
    name: "Growth Partner",
    price: demoPrice("growth"),
    disclosure: "ally",
    partner: SUMMIT,
    doctorTested: false,
    sessions: 4,
    features: 4,
    fullReports: true,
    revShare: false,
    laneLocked: false,
    includes: demoIncludes("growth"),
    pages: ["partner-page", "discounts", "portal", "session", "weekly-adjustment", "report"],
  },
  {
    key: "category-owner",
    name: "Category Owner",
    price: demoPrice("category-owner"),
    disclosure: "anchor",
    partner: NORTHLINE,
    doctorTested: false,
    sessions: 4,
    features: 12,
    fullReports: true,
    revShare: false,
    laneLocked: true,
    includes: demoIncludes("category-owner"),
    pages: ["partner-page", "discounts", "portal", "session", "weekly-adjustment", "report"],
  },
];

export const PAGE_INFO: Record<DemoPageKey, { label: string; who: string }> = {
  "partner-page": { label: "Your partner page", who: "What doctors see" },
  discounts: { label: "Member Discounts listing", who: "What doctors see" },
  portal: { label: "Member Discounts in the member portal", who: "What members see" },
  session: { label: "Live Zoom demo", who: "What members see" },
  "weekly-adjustment": { label: "Weekly Adjustment feature", who: "What members and followers see" },
  report: { label: "Your results", who: "What you see" },
};

// One line Dr. Ray can say out loud on the call, per tier and page.
export function talkTrack(tier: DemoTier, page: DemoPageKey): string {
  const p = tier.partner.name;
  switch (page) {
    case "partner-page":
      if (tier.laneLocked) return `This is your page. You are the only ${tier.partner.lane?.toLowerCase()} partner on NeuroChiro for 12 months, and the page says so.`;
      return `This is your page in the doctor portal. Doctors read about you, see your member perk, and tap I am interested.`;
    case "discounts":
      return tier.laneLocked
        ? `Here is the Member Discounts directory. Doctors browsing tables see one partner, you.`
        : `Here is the Member Discounts directory. Doctors browse by category and land on your card.`;
    case "portal":
      return `This is inside the member portal. A paying member reveals your code here, clicks through to buy, and tells us what they saved.`;
    case "session":
      return `This is a live Zoom demo. You show member doctors how your product works, they register in the portal, and the replay stays in Events.`;
    case "weekly-adjustment":
      return `This is The Weekly Adjustment, my live show every Thursday. You get a guest spot each quarter, and it is labeled as a paid partnership.`;
    case "report":
      return `This is what you get: live click and lead tracking in your partner portal, plus a quarterly summary.`;
  }
}

export function tierByKey(key: string): DemoTier | null {
  return DEMO_TIERS.find((tier) => tier.key === key) ?? null;
}

export function demoHref(tier: DemoTierKey, page: DemoPageKey): string {
  return `/partners/demo/${tier}/${page}`;
}

export function neighbors(tier: DemoTier, page: DemoPageKey): { prev: DemoPageKey | null; next: DemoPageKey | null } {
  const i = tier.pages.indexOf(page);
  return { prev: i > 0 ? tier.pages[i - 1] : null, next: i >= 0 && i < tier.pages.length - 1 ? tier.pages[i + 1] : null };
}

export const PLAN_NOTES = PARTNER_TIERS.map((tier) => ({
  name: tier.name,
  price: demoPrice(tier.key),
  note: tier.bestFor,
  href: `/partners/demo/${tier.key}/partner-page`,
}));

// Partner portal (the logged-in view a partner sees). Example data for Summit Supplements on Growth Partner.
export type PortalSectionKey = "home" | "doctors" | "sessions" | "offer" | "features" | "assets" | "library" | "report";

// status: "promised" = a package on /marketplace/pricing includes it. "code" = exists in the repo today.
// "preview" = a new idea Dr. Ray has to approve before it is sold. Shown on screen as a Preview pill.
export const PORTAL_SECTIONS: { key: PortalSectionKey; label: string; status: "promised" | "code" | "preview"; say: string }[] = [
  { key: "home", label: "Home", status: "preview", say: "This is your home base. Every doctor who sees you, claims your perk or joins your session shows up here, live." },
  { key: "doctors", label: "Doctor connections", status: "promised", say: "These are doctors who raised their hand: asked a question, booked a call, or asked for a follow up. They chose to share their contact, we never sell a list." },
  { key: "sessions", label: "Live demos", status: "promised", say: "Post a live Zoom demo here, members register in their portal, and you watch the registrants come in. After, you see who attended and who wants a follow up." },
  { key: "offer", label: "Member offer", status: "code", say: "This is your member perk. Change it any time, and it updates on your page, in Member Discounts and in the member portal." },
  { key: "features", label: "Feature calendar", status: "preview", say: "Here is every time you are in front of doctors this year: Weekly Adjustment features, sessions, and Partner Spotlight features." },
  { key: "assets", label: "Co-marketing kit", status: "preview", say: "Everything you need to tell your own audience you partner with NeuroChiro, already labeled the right way." },
  { key: "library", label: "Resource library", status: "preview", say: "Upload articles and resources once. Members find them on your page and in Member Discounts." },
  { key: "report", label: "Results", status: "promised", say: "Live click and lead tracking in your partner portal, plus the quarterly summary." },
];

export const PORTAL_STATS = [
  { label: "Partner page views", value: "1,240", delta: "+18% vs last month" },
  { label: "Perk claims", value: "86", delta: "+11 this week" },
  { label: "Session registrants", value: "64", delta: "Next session Jan 21" },
  { label: "Tracked clicks", value: "412", delta: "+9% vs last month" },
  { label: "Doctors who raised a hand", value: "23", delta: "6 new this week" },
];

export const PORTAL_FEED = [
  { when: "2 min ago", text: "Dr. Jamie Kessler in Denver, CO registered for your session", kind: "session" },
  { when: "14 min ago", text: "A member in Texas revealed your code", kind: "claim" },
  { when: "1 hr ago", text: "Dr. Priya Shah in Raleigh, NC asked a question on your page", kind: "question" },
  { when: "3 hr ago", text: "A member logged $180 saved with your perk", kind: "claim" },
  { when: "Yesterday", text: "Dr. Marcus Tate in Tampa, FL asked for a follow up after the replay", kind: "followup" },
  { when: "Yesterday", text: "Your Weekly Adjustment feature is confirmed for Feb 4", kind: "feature" },
];

export const PORTAL_DOCTORS = [
  { name: "Dr. Jamie Kessler", email: "jamie@example.com", place: "Denver, CO", office: "Example Family Chiropractic", action: "Registered for your session", detail: "Shared contact at registration", when: "Today" },
  { name: "Dr. Priya Shah", email: "priya@example.com", place: "Raleigh, NC", office: "Example Wellness Center", action: "Asked a question", detail: "\u201cDo you offer community member home delivery in NC?\u201d", when: "Today" },
  { name: "Dr. Marcus Tate", email: "marcus@example.com", place: "Tampa, FL", office: "Example Spine and Family", action: "Asked for a follow up", detail: "After watching the replay", when: "Yesterday" },
  { name: "Dr. Elena Ruiz", email: "elena@example.com", place: "Austin, TX", office: "Example Kids Chiropractic", action: "Booked a call", detail: "Thursday 2:00 PM ET, 15 minutes", when: "Mon" },
  { name: "Dr. Sam Walsh", email: "sam@example.com", place: "Columbus, OH", office: "Example Chiropractic", action: "Claimed perk and shared contact", detail: "Wants an office pricing sheet", when: "Mon" },
];

export const PORTAL_FEATURES = [
  { date: "Jan 21, 2027", what: "Live Zoom demo", where: "Member portal, live on Zoom, replay in Events", status: "Included", ok: true },
  { date: "Feb 4, 2027", what: "Weekly Adjustment guest spot", where: "Dr. Ray's Instagram Live", status: "Included", ok: true },
  { date: "Feb 2027", what: "Monthly doctor email spotlight", where: "NeuroChiro doctor email", status: "Included", ok: true },
  { date: "Feb 2027", what: "Weekly social post or story", where: "NeuroChiro social media", status: "Included", ok: true },
  { date: "Mar 2027", what: "Quarterly Partner Spotlight", where: "NeuroChiro social and doctor portal", status: "Included", ok: true },
  { date: "Mar 2027", what: "Quarterly results summary", where: "Your partner portal", status: "Included", ok: true },
  { date: "Apr 22, 2027", what: "Live Zoom demo", where: "Member portal, live on Zoom, replay in Events", status: "Included", ok: true },
  { date: "Jun 2027", what: "Booth at a NeuroChiro event", where: "In person", status: "Preview", ok: false },
];
