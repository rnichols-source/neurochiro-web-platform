// Hardcoded example data for the partner sales walkthrough at /partners/demo.
// Every partner, doctor and number here is made up. Nothing reads or writes Supabase.
// Tier contents mirror /marketplace/pricing. Do not add deliverables that page does not promise.

export type DemoTierKey = "ally" | "founding" | "performance" | "exclusive";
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

export const SUMMIT: DemoPartner = {
  name: "Summit Supplements",
  slug: "summit-supplements",
  initials: "SS",
  category: "Professional Supplements",
  shortDescription: "Practitioner-grade supplements made for nervous system focused offices.",
  about:
    "Summit Supplements makes practitioner-grade formulas for chiropractic offices. Doctors order for the office, keep a small shelf for patients, and can set up home delivery so patients reorder without calling the front desk.\n\nThis is a made-up company for the NeuroChiro partner walkthrough.",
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
    "Patient home delivery with your office credited",
    "Clinical team that answers doctor questions",
  ],
  products: [
    { name: "Calm Magnesium", description: "Magnesium glycinate blend for evening routines.", price: "Office price $18" },
    { name: "Omega Focus", description: "High EPA fish oil, lemon flavor, 60 servings.", price: "Office price $24" },
    { name: "Kids Daily D3", description: "Liquid vitamin D3 drops for families.", price: "Office price $12" },
    { name: "Recovery Electrolytes", description: "Sugar free electrolyte mix for active patients.", price: "Office price $20" },
  ],
  faq: [
    { question: "Do patients order directly?", answer: "Yes. You can share your office link so patients order for home delivery and your office is credited." },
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
    title: "Building a supplement shelf your patients actually use",
    host: "Dana Park, ND",
    hostTitle: "Head of Clinical Education, Summit Supplements",
    when: "Thursday, January 21, 2027 at 12:00 PM ET",
    length: "30 minutes, live on Zoom, replay saved in the portal",
    outline: [
      "What a simple three product shelf looks like",
      "How to talk about supplements without overpromising",
      "Setting up home delivery so patients reorder on their own",
      "Live questions from member doctors",
    ],
  },
  trial: {
    doctors: 12,
    weeks: 8,
    quotes: [
      { doctor: "Dr. Jamie K.", city: "Denver, CO", text: "Patients actually reorder. Home delivery took the follow up off my front desk." },
      { doctor: "Dr. Priya S.", city: "Raleigh, NC", text: "Clean labels and the team answered every question within a day." },
      { doctor: "Dr. Marcus T.", city: "Tampa, FL", text: "Easy to stock, easy to explain. We kept it on the shelf after the trial." },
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
    length: "30 minutes, live on Zoom, replay saved in the portal",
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
      { doctor: "Dr. Jamie K.", city: "Denver, CO", text: "Setup took an afternoon and the drops are smooth." },
      { doctor: "Dr. Priya S.", city: "Raleigh, NC", text: "Our team noticed the height range right away." },
    ],
  },
  lane: "Adjusting tables",
};

export type DemoTier = {
  key: DemoTierKey;
  name: string;
  price: string;
  disclosure: "ally" | "anchor";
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

export const DEMO_TIERS: DemoTier[] = [
  {
    key: "ally",
    name: "Ally",
    price: "$1,490 / year",
    disclosure: "ally",
    partner: SUMMIT,
    doctorTested: false,
    sessions: 0,
    features: 0,
    fullReports: false,
    revShare: false,
    laneLocked: false,
    includes: ["A vendor page", "A member-wallet perk", "A Synapse listing", "Basic link tracking"],
    pages: ["partner-page", "discounts", "portal", "report"],
  },
  {
    key: "founding",
    name: "Founding Partner",
    price: "$750 / month, or $8,100 a year up front",
    disclosure: "anchor",
    partner: SUMMIT,
    doctorTested: true,
    sessions: 4,
    features: 4,
    fullReports: true,
    revShare: false,
    laneLocked: false,
    includes: [
      "Everything in Ally",
      "A doctor-tested trial with a Doctor-Tested badge",
      "4 teaching sessions (one a quarter)",
      "4 Weekly Adjustment features",
      "Behind-the-product content",
      "A NeuroChiro tracking link",
      "Quarterly results reports",
      "A 12-month price lock",
    ],
    pages: ["partner-page", "discounts", "portal", "session", "weekly-adjustment", "report"],
  },
  {
    key: "performance",
    name: "Founding Partner, Performance",
    price: "$500 / month + a share of tracked sales",
    disclosure: "anchor",
    partner: SUMMIT,
    doctorTested: false,
    sessions: 2,
    features: 2,
    fullReports: true,
    revShare: true,
    laneLocked: false,
    includes: [
      "Everything in Ally",
      "2 teaching sessions",
      "2 Weekly Adjustment features",
      "A NeuroChiro tracking link",
      "Quarterly results reports",
      "A 12-month price lock",
    ],
    pages: ["partner-page", "discounts", "portal", "session", "weekly-adjustment", "report"],
  },
  {
    key: "exclusive",
    name: "Exclusive Founding Partner",
    price: "from $15,000 / year, paid up front",
    disclosure: "anchor",
    partner: NORTHLINE,
    doctorTested: true,
    sessions: 4,
    features: 4,
    fullReports: true,
    revShare: false,
    laneLocked: true,
    includes: [
      "Everything in Founding Partner",
      "Your product lane locked for 12 months",
      "Renewal can rise no more than 25%",
    ],
    pages: ["partner-page", "discounts", "portal", "session", "weekly-adjustment", "report"],
  },
];

export const PAGE_INFO: Record<DemoPageKey, { label: string; who: string }> = {
  "partner-page": { label: "Your partner page", who: "What doctors see" },
  discounts: { label: "Member Discounts listing", who: "What doctors see" },
  portal: { label: "Synapse in the member portal", who: "What members see" },
  session: { label: "Teaching session", who: "What members see" },
  "weekly-adjustment": { label: "Weekly Adjustment feature", who: "What members and followers see" },
  report: { label: "Your results", who: "What you see" },
};

// One line Dr. Ray can say out loud on the call, per tier and page.
export function talkTrack(tier: DemoTier, page: DemoPageKey): string {
  const p = tier.partner.name;
  switch (page) {
    case "partner-page":
      if (tier.laneLocked) return `This is your page. You are the only ${tier.partner.lane?.toLowerCase()} partner on NeuroChiro for 12 months, and the page says so.`;
      if (tier.doctorTested) return `This is your page. Member doctors tried ${p} first, so you carry the Doctor-Tested badge, real doctor quotes, and your teaching sessions.`;
      if (tier.key === "performance") return `This is your page, with your perk, your products and your teaching sessions. You pay less up front and share tracked sales.`;
      return `This is your page on neurochiro.co. Doctors read about you, see your products, and ask you questions right here.`;
    case "discounts":
      return tier.laneLocked
        ? `Here is the Member Discounts directory. Doctors browsing tables see one partner, you.`
        : `Here is the Member Discounts directory. Doctors browse by category and land on your card.`;
    case "portal":
      return `This is inside the member portal. A paying member reveals your code here, clicks through to buy, and tells us what they saved.`;
    case "session":
      return `This is a teaching session. You teach member doctors live, they register in the portal, and the replay stays there and on your page.`;
    case "weekly-adjustment":
      return `This is The Weekly Adjustment, my live show every Thursday. You get featured ${tier.features} times a year, and it is labeled as a paid partnership.`;
    case "report":
      return tier.fullReports
        ? `This is what you get every quarter: page views, code reveals, tracked clicks, sales and session numbers.`
        : `Ally gets basic link tracking, so you see how many doctors clicked through to you.`;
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

export const ADDON_NOTES = [
  { name: "Spotlight feature", price: "$500", note: "Your brand read on a NeuroChiro Spotlight interview.", href: "/spotlight", built: true },
  { name: "Proof Panel (doctor-tested trial)", price: "$2,500", note: "Member doctors try the product and you earn the Doctor-Tested badge. Shown on the Founding Partner page.", href: "/partners/demo/founding/partner-page#doctor-tested", built: false },
  { name: "Seminar teaching slot", price: "$1,000", note: "A teaching slot at a NeuroChiro seminar.", href: "/seminars", built: true },
  { name: "Student Launch Kit", price: "$2,500", note: "Your offer in front of chiropractic students starting their careers.", href: null, built: false },
];
