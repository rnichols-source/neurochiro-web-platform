export type NavItem = { name: string; href: string; desc?: string };
export type NavMenu = {
  id: "learn" | "chiro" | "partners";
  label: string;
  /** Heading used for the same group in the mobile menu. */
  mobileHeading: string;
  items: NavItem[];
};

export const QUIZ_LINK: NavItem = { name: "Take the quiz", href: "/quiz?source=navbar" };

export const LEARN_ITEMS: NavItem[] = [
  { name: "Start here", href: "/learn", desc: "New to nervous system chiropractic? Begin here." },
  { name: "What is nervous system chiropractic?", href: "/learn/foundations", desc: "The basics, in plain language." },
  { name: "FAQ", href: "/learn/faq", desc: "Answers to common patient questions." },
  { name: "Doctor Spotlight", href: "/spotlight", desc: "Live interviews with nervous system chiropractors." },
  { name: "Join the patient list", href: "/list?source=nav", desc: "Get updates when doctors join near you." },
];

export const PARTNER_ITEMS: NavItem[] = [
  { name: "Become a Partner", href: "/marketplace/pricing", desc: "Packages for brands that want to reach nervous system chiropractors." },
  { name: "Member Discounts", href: "/marketplace", desc: "Exclusive deals on supplements, equipment and tools from NeuroChiro partners." },
];

/** The first chiropractor item is the join link, so its label comes from a flag. */
export function buildMenus(joinMenuLabel: string, joinMenuHref: string): NavMenu[] {
  return [
    { id: "learn", label: "Learn", mobileHeading: "For patients", items: LEARN_ITEMS },
    {
      id: "chiro",
      label: "For chiropractors",
      mobileHeading: "For chiropractors",
      items: [
        { name: joinMenuLabel, href: joinMenuHref, desc: "Get listed and receive appointment requests." },
        { name: "Membership", href: "/pro?source=nav", desc: "What members get and what it costs." },
        { name: "NeuroChiro TV", href: "/tv", desc: "A new patient education slideshow for your waiting-room TV every month." },
        { name: "Seminars", href: "/seminars", desc: "Find or list chiropractic seminars." },
        { name: "Associate jobs", href: "/jobs", desc: "Find or post an associateship." },
        { name: "Students", href: "/students", desc: "Membership for chiropractic students." },
        { name: "Store", href: "/store", desc: "Merch for chiropractors and their patients." },
      ],
    },
    { id: "partners", label: "Partners", mobileHeading: "For partners", items: PARTNER_ITEMS },
  ];
}

export const COMPANY_ITEMS: NavItem[] = [
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];
