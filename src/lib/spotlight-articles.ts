import { spotlightEpisodes, type SpotlightEpisode } from '../app/(public)/spotlight/spotlight-data.ts'

/**
 * Article pages for NeuroChiro Spotlight interviews, at /spotlight/<slug>.
 *
 * Each page is written from the published episode and its Riverside transcript.
 * Rules for this file:
 * - A quote is a short, word-for-word span of what the guest said in the episode.
 * - Facts come from the interview or from the doctor's own NeuroChiro profile.
 * - No outcome promises. Quotes about conditions or medication are left out.
 */

export type SpotlightTakeaway = {
  /** Plain-language point, written by us. */
  heading: string
  /** Word-for-word from the guest. */
  quote: string
}

export type SpotlightProfileLink = {
  /** Directory slug, for example dr-jared-spitz */
  slug: string
  /** Person name used in Article schema */
  name: string
  /** Button text */
  label: string
}

export type SpotlightGuest = {
  doctorName: string
  doctorSlug: string
  clinicName: string
  city: string
  state: string
  /** Share image when the interview has no episode thumbnail. */
  image?: string
}

export type SpotlightArticle = {
  slug: string
  episodeId: string
  /**
   * US city page slug on neurochiro.co, for example raleigh-nc.
   * Omit when the find-a-doctor link is ctaPath instead.
   */
  citySlug?: string
  /**
   * Site path for the find-a-doctor button when there is no US city page.
   * Example: /directory/locations/uk
   */
  ctaPath?: string
  /** Place name as shown in the call to action */
  cityLabel: string
  /** Button text for episode.doctorSlug. Defaults to the episode name. */
  profileLabel?: string
  /** More NeuroChiro profiles, such as a co-owner or a second office. */
  alsoProfiles?: SpotlightProfileLink[]
  /** Page title and H1 */
  title: string
  description: string
  intro: string[]
  covers: string[]
  takeaways: SpotlightTakeaway[]
  about: string[]
  /** ISO day (YYYY-MM-DD). Existing articles keep SPOTLIGHT_ARTICLE_DATE. */
  date?: string
  /**
   * YouTube embed, publish time, and episode number from the interview.
   * When episodeId matches spotlight data, the page uses that published episode.
   */
  videoUrl?: string
  publishedAt?: string
  episodeNumber?: number
  /** ISO 8601 runtime, for example PT25M5S. */
  duration?: string
  /** Doctor details used when the episode row is not available. */
  guest?: SpotlightGuest
}

export const SPOTLIGHT_ARTICLE_DATE = '2026-12-03'

export function spotlightArticleDate(article: SpotlightArticle): string {
  return article.date ?? SPOTLIGHT_ARTICLE_DATE
}

/** Find-a-doctor path. US articles use /chiropractor/<citySlug>. */
export function spotlightFindPath(article: SpotlightArticle): string {
  if (article.ctaPath) return article.ctaPath
  if (article.citySlug) return `/chiropractor/${article.citySlug}`
  return '/directory'
}

export const spotlightArticles: SpotlightArticle[] = [
  {
    slug: 'alisha-davis-raleigh-nc',
    episodeId: 'ep-009',
    citySlug: 'raleigh-nc',
    cityLabel: 'Raleigh, NC',
    title: 'Dr. Alisha Davis: Family Chiropractor in Raleigh, NC',
    description:
      'Watch Dr. Alisha Davis of Davis Family Chiropractic in Raleigh, NC talk about growing up in a chiropractic family and caring for kids and parents together.',
    intro: [
      'Dr. Alisha Davis has practiced for 28 years at Davis Family Chiropractic in Raleigh, North Carolina. She is a second-generation chiropractor, and her father and her sister are both in the profession.',
      'In this NeuroChiro Spotlight interview she explains how she grew up under care, why she checks children from birth, and why she wants her office to feel like home.',
    ],
    covers: [
      'Growing up with a chiropractor father and a chiropractor sister',
      'Why she chose to work with children',
      'What it looks like when whole families come in',
      'What she enjoys most about the work',
    ],
    takeaways: [
      {
        heading: 'She grew up under care',
        quote: 'I grew up being adjusted.',
      },
      {
        heading: 'Why she checks children from birth',
        quote: "we need to make sure that we're checking them from birth",
      },
      {
        heading: 'Why she talks about the nervous system with every patient',
        quote: 'we live our life through our nervous system',
      },
      {
        heading: 'An office that feels like home',
        quote: 'We want it to feel like home.',
      },
      {
        heading: 'Whole families, one visit',
        quote: 'whole families are coming in and getting adjusted',
      },
    ],
    about: [
      'Dr. Davis holds the ICPA Diplomate in Pediatrics, which is listed on her NeuroChiro profile. Davis Family Chiropractic welcomes families, including babies and children.',
      'If you live in or near Raleigh and want a chiropractor who works with the whole family, start with her profile and watch the full interview.',
    ],
  },
  {
    slug: 'ryan-maxwell-park-ridge-il',
    episodeId: 'ep-006',
    citySlug: 'park-ridge-il',
    cityLabel: 'Park Ridge, IL',
    title: 'Dr. Ryan Maxwell: Family Chiropractor in Park Ridge, IL',
    description:
      'Dr. Ryan Maxwell of Silver Lining Chiropractic in Park Ridge, IL explains how he explains the nervous system to families and why he goes at a child\u2019s pace.',
    intro: [
      'Dr. Ryan Maxwell owns Silver Lining Chiropractic in Park Ridge, Illinois,. He played college baseball at Monmouth, then found chiropractic after an ankle injury that physical therapy did not fully settle.',
      'He opened the practice in November 2020 and leads a three doctor team. About 60 percent of his patients are children and expecting mothers, so much of this NeuroChiro Spotlight interview is about how he talks with parents.',
    ],
    covers: [
      'How an ankle injury led from baseball to chiropractic',
      'How he explains the nervous system to a new patient',
      'What nervous system scans show and why he uses them',
      'How he adjusts children at their own pace',
    ],
    takeaways: [
      {
        heading: 'He starts with the nervous system',
        quote: 'the most important part of your entire body is your nervous system',
      },
      {
        heading: 'Measuring instead of guessing',
        quote: "we don't want to guess",
      },
      {
        heading: 'Care for children is gentle and paced',
        quote: "I meet them where they're at.",
      },
      {
        heading: 'How gentle it can be',
        quote: 'like checking the ripeness of a tomato or touching a stick of butter',
      },
      {
        heading: 'Why time matters in the visit',
        quote: 'Time is like your best friend.',
      },
      {
        heading: 'His advice to patients',
        quote: "take control of your health. It's your body.",
      },
    ],
    about: [
      'Silver Lining Chiropractic is a three doctor practice in Park Ridge. Dr. Maxwell graduated from Palmer College of Chiropractic in 2018. His NeuroChiro profile lists his office details and how to request a visit.',
      'If you are near Chicago and want to meet him before you book, watch the interview, then open his profile.',
    ],
  },
  {
    slug: 'danika-phillips-oakland-ca',
    episodeId: 'ep-011',
    citySlug: 'oakland-ca',
    cityLabel: 'Oakland, CA',
    title: 'Dr. Danika Phillips: Chiropractor in Oakland, CA',
    description:
      'Dr. Danika Phillips of Fika Chiropractic in Oakland, CA shares her story, how she adjusts children and babies, and what to expect at a first visit.',
    intro: [
      'Dr. Danika Phillips is the founder of Fika Chiropractic in Oakland, California. She is a former Canadian hockey player.',
      'In this NeuroChiro Spotlight interview she explains why her care is about more than pain, how she works with newborns and children, and what parents who feel nervous about a first visit can expect.',
    ],
    covers: [
      'Her background as a Canadian hockey player',
      'Why she calls her approach nervous system focused',
      'What adjusting a baby or a child really involves',
      'Where the name Fika comes from',
    ],
    takeaways: [
      {
        heading: 'Care is not only about pain',
        quote: "it's not really about pain",
      },
      {
        heading: 'Children are met where they are',
        quote: "we meet your child where they're at",
      },
      {
        heading: 'Parents are often surprised how gentle it is',
        quote: 'most people are often surprised how light and gentle it really can be',
      },
      {
        heading: 'It is not about the sound',
        quote: "it's not really about the crack",
      },
      {
        heading: 'If you are on the fence, start with two visits',
        quote: "come in for the first two visits, see exactly what's going on with your child",
      },
      {
        heading: 'The meaning of Fika',
        quote: 'It means coffee break. It means pause.',
      },
    ],
    about: [
      'Fika Chiropractic focuses on pediatric and prenatal care, and Dr. Phillips uses nervous system scans alongside her exam. Her NeuroChiro profile lists her hours and how to request an appointment.',
      'If you live in the Bay Area and have questions about bringing a child in, her interview answers many of them.',
    ],
  },
  {
    slug: 'kara-zuleg-mendham-nj',
    episodeId: 'ep-002',
    citySlug: 'mendham-township-nj',
    cityLabel: 'Mendham Township, NJ',
    title: 'Dr. Kara Zuleg: Chiropractor in Mendham, NJ',
    description:
      'Dr. Kara Zuleg of Hand in Hand Chiropractic in Mendham, NJ talks about growing up under chiropractic care and why she practices nervous system based care.',
    intro: [
      'Dr. Kara Zuleg owns Hand in Hand Chiropractic in Mendham, New Jersey, about fifteen minutes from Morristown. She received her first adjustment at two weeks old and has been under chiropractic care her whole life.',
      'In this NeuroChiro Spotlight interview she explains why she joined NeuroChiro, what drew her to nervous system based care, and how one question from her own chiropractor set her path.',
    ],
    covers: [
      'Growing up as a chiropractic patient',
      'The question her chiropractor asked her in high school',
      'Why she wanted care that goes beyond pain',
      'What it means to care for families in her community',
    ],
    takeaways: [
      {
        heading: 'Under care from the first weeks of life',
        quote: 'at two weeks old',
      },
      {
        heading: 'The question that started her career',
        quote: 'Did you ever consider becoming a chiropractor?',
      },
      {
        heading: 'Why she chose nervous system based care',
        quote: 'more holistic based and not just pain based',
      },
      {
        heading: 'Care for the whole family',
        quote: 'support our health naturally',
      },
      {
        heading: 'Paying attention to small changes',
        quote: 'we see changes every day in real time',
      },
    ],
    about: [
      'Hand in Hand Chiropractic serves families in and around Mendham, with a focus on prenatal and pediatric care. Her NeuroChiro profile has her office details and a way to request a visit.',
      'If you are in northern New Jersey and want care for your whole family, start with her interview.',
    ],
  },
  {
    slug: 'jordan-wolff-new-york-ny',
    episodeId: 'ep-001',
    citySlug: 'new-york-ny',
    cityLabel: 'New York, NY',
    title: 'Dr. Jordan Wolff: Chiropractor in Midtown Manhattan',
    description:
      'Dr. Jordan Wolff of Sutton Place Chiropractic in Midtown Manhattan shares what it is like to grow up in a chiropractic family and practice in his father\u2019s office.',
    intro: [
      'Dr. Jordan Wolff practices at Sutton Place Chiropractic in Midtown East, New York City, in the same office his father opened forty years ago. He graduated from Life University in 2013.',
      'In Episode 1 of NeuroChiro Spotlight he talks about growing up in a chiropractic household, why he does not wait for pain, and the day he adjusted his own daughter in the delivery room.',
    ],
    covers: [
      'Life in a family of chiropractors',
      'Practicing in the office his father opened',
      'Why he sees patients before they are in pain',
      'Families he has followed for a decade',
    ],
    takeaways: [
      {
        heading: 'A lifetime under care',
        quote: 'I have never not known what it feels like to be under chiropractic care.',
      },
      {
        heading: 'The same office for forty years',
        quote: 'the office that my father opened forty years ago',
      },
      {
        heading: 'No pain needed',
        quote: "you don't need to be in pain to benefit from going to a chiropractor",
      },
      {
        heading: 'Watching families grow',
        quote: 'now the kids are ten years old',
      },
      {
        heading: 'A full circle moment',
        quote: 'I adjusted my daughter in the delivery room the day she was born.',
      },
    ],
    about: [
      'Sutton Place Chiropractic is in Midtown East, which he describes as right in the middle of the city. His NeuroChiro profile lists the office and how to request a visit.',
      'If you are looking for a chiropractor in New York City, watch the interview first and see if his approach fits.',
    ],
  },
  {
    slug: 'taylor-cox-fuquay-varina-nc',
    episodeId: 'ep-022',
    citySlug: 'fuquay-varina-nc',
    cityLabel: 'Fuquay-Varina, NC',
    title: 'Dr. Taylor Cox: Family Chiropractor in Fuquay-Varina, NC',
    description:
      'Dr. Taylor Cox of Hometown Chiropractic in Fuquay-Varina, NC talks about mission trips, nervous system scans, and building a home away from home for families.',
    intro: [
      'Dr. Taylor Cox owns Hometown Chiropractic in Fuquay-Varina, North Carolina, and cares for families across Fuquay-Varina, Holly Springs, and the Raleigh area. She is Webster certified through the ICPA and a Level 1 tongue tie and latch assessment provider.',
      'In this NeuroChiro Spotlight interview she describes how a summer job in a chiropractor\u2019s office set her path, what two mission trips taught her about listening to patients, and why she chose the name Hometown.',
    ],
    covers: [
      'A CNA license at 17 and a summer in a chiropractic office',
      'What mission trips to Haiti taught her about patients',
      'Why her office is called Hometown Chiropractic',
      'How her office uses scans to show families what it finds',
    ],
    takeaways: [
      {
        heading: 'Listening beyond the words',
        quote: "understand what they need, not what they're telling me",
      },
      {
        heading: 'A home away from home',
        quote: 'I wanted to create something that was a home away from home.',
      },
      {
        heading: 'Catching things early',
        quote: "we're catching them before they're problematic",
      },
      {
        heading: 'Showing patients their own results',
        quote: "you're not crazy. It's all right here.",
      },
    ],
    about: [
      'Hometown Chiropractic is pediatric certified through The Pediatric Experience, and Dr. Cox is working toward her ICPA Diplomate. Her NeuroChiro profile lists her office and how to request a visit.',
      'If you are in the Raleigh area and want a practice built around families, her interview is a good place to start.',
    ],
  },
  {
    slug: 'andrew-burd-nashville-tn',
    episodeId: 'ep-014',
    citySlug: 'nashville-tn',
    cityLabel: 'Nashville, TN',
    title: 'Dr. Andrew Burd: Upper Cervical Chiropractor in Nashville',
    description:
      'Dr. Andrew Burd of The Foundry Chiropractic and Upper Cervical in Nashville explains upper cervical and tonal care in plain language.',
    intro: [
      'Dr. Andrew Burd is the owner and clinic director of The Foundry Chiropractic & Upper Cervical in Nashville, Tennessee. He graduated from Palmer College of Chiropractic, is certified in the Webster Technique, and has advanced training in Tonal Chiropractic Analysis.',
      'In this NeuroChiro Spotlight interview he explains upper cervical care for people who have never heard the term, how tonal work fits with it, and how he cares for expecting mothers. He also tells how a music career and a persistent chiropractor in Chicago led him back to the profession.',
    ],
    covers: [
      'What upper cervical chiropractic focuses on',
      'How tonal analysis and upper cervical care fit together',
      'What Webster care looks like for expecting mothers',
      'The story behind the name The Foundry',
    ],
    takeaways: [
      {
        heading: 'What upper cervical care focuses on',
        quote: 'upper cervical work focuses on that unique function',
      },
      {
        heading: 'Small, specific input',
        quote: 'how can we give just enough information to get the brain and the nervous system to change',
      },
      {
        heading: 'Tracking change from visit to visit',
        quote: "we want to track how your body's changing",
      },
      {
        heading: 'A fresh look every visit',
        quote: 'we always have a fresh set of eyes',
      },
      {
        heading: 'Care that includes the baby',
        quote: "we're honoring the needs of both",
      },
    ],
    about: [
      'He was named the Tennessee Chiropractic Association\u2019s Rising Chiropractor of the Year in 2025. His NeuroChiro profile lists The Foundry\u2019s address and how to request a visit.',
      'If you are in Nashville and have been looking for an upper cervical chiropractor, watch the interview and compare it with your own questions.',
    ],
  },
  {
    slug: 'benjamin-martin-ballincollig',
    episodeId: 'ep-031',
    ctaPath: '/directory/locations/eu',
    cityLabel: 'Europe',
    date: '2026-12-18',
    title: 'Dr. Benjamin Martin: Chiropractor in Cork, Ireland',
    description:
      'Dr. Benjamin Martin of Optimal Chiropractic in Ballincollig, Cork, Ireland talks about 24 years in practice, keeping care simple, and why chiropractic is a process.',
    intro: [
      'Dr. Benjamin Martin has practiced at Optimal Chiropractic in Ballincollig, County Cork, Ireland for over 24 years. In 2025 he became President of the Chiropractic Association of Ireland.',
      'He found chiropractic at 14 after a rugby injury kept him off the field. His grandmother was under chiropractic care and saw changes in her posture and mobility. He grew up between France and Australia, planned a 12-month trip to Europe, and has stayed in Ireland for 24 years.',
      'In this NeuroChiro Spotlight interview he talks about a long-tenured team, including a chiropractic assistant retiring after nearly 20 years, why he keeps chiropractic simple, how INSiGHT nervous system scans let patients see what is happening, and why care is a process rather than one visit.',
    ],
    covers: [
      'How a rugby injury at 14 led him to chiropractic',
      'A planned year in Europe that became 24 years in Ireland',
      'Why he keeps chiropractic simple for patients',
      'How INSiGHT scans show patients their nervous system',
      'Why he describes care as a process, not one visit',
    ],
    takeaways: [
      {
        heading: 'The nervous system comes first',
        quote: 'At the end of the day, the nervous system controlling everything, right?',
      },
      {
        heading: 'Keep chiropractic simple',
        quote: 'I think we as chiropractors, we love to complicate things',
      },
      {
        heading: 'Care is a process',
        quote: "I wish they had a better understanding of the fact that it's a process.",
      },
      {
        heading: 'Patients have to be able to find you',
        quote: 'You just gotta be out there and put yourself in front of them.',
      },
      {
        heading: 'Give it a couple of months',
        quote: 'Just try it for a couple of months.',
      },
    ],
    about: [
      'Optimal Chiropractic serves patients in Ballincollig, County Cork. His NeuroChiro profile lists the office and how to request a visit.',
      'If you are in Ireland, start with his profile and the full interview. The European directory lists NeuroChiro doctors in Ireland and across Europe.',
    ],
  },
  {
    slug: 'hannah-emmett-kingston',
    episodeId: 'ep-032',
    ctaPath: '/directory/locations/uk',
    cityLabel: 'the UK',
    date: '2026-12-18',
    title: 'Dr. Hannah Emmett: Chiropractor in Kingston, UK',
    description:
      'Dr. Hannah Emmett of Anttz Family Chiropractic in Kingston upon Thames, UK explains Network Spinal care and why every person should get the nervous system checked.',
    intro: [
      'Dr. Hannah Emmett leads Anttz Family Chiropractic in Kingston upon Thames, in the UK. A dance injury led her to chiropractic, and at Palmer Lyceum in 2003 she saw that the work is about more than pain.',
      'She nearly walked away during school in the UK. Mentors, including Brian Kelly, encouraged her to train at Life West in California, where she got involved in Network Spinal care. She then returned to the UK, where she is one of about 30 Network Spinal chiropractors.',
    ],
    covers: [
      'A dance injury that led her to chiropractic',
      'What changed for her at Palmer Lyceum in 2003',
      'Training at Life West, then coming home to the UK',
      'The elastic band analogy she uses for the spinal cord',
      'Why she calls her role a facilitator',
    ],
    takeaways: [
      {
        heading: 'The body already knows',
        quote: 'Your body knows what to do.',
      },
      {
        heading: 'When the body is not aligned',
        quote: 'The muscles are always overworking when the body is not aligned.',
      },
      {
        heading: 'Pain is not normal',
        quote: "No, pain's not normal.",
      },
      {
        heading: 'Intention comes first',
        quote: 'everything is always about intention.',
      },
      {
        heading: 'Get the nervous system checked',
        quote: "every single person should get their nervous system checked to make sure it's functioning",
      },
    ],
    about: [
      'She describes the spinal cord with an elastic band analogy, and she sees her role as a facilitator, helping the body do what it already knows how to do. Her NeuroChiro profile lists Anttz Family Chiropractic and how to request a visit.',
      'If you are in the UK and want to hear how she explains this work to patients, watch the interview and then open her profile.',
    ],
  },
  {
    slug: 'kirsten-jared-spitz-bothell',
    episodeId: 'ep-033',
    citySlug: 'bothell-wa',
    cityLabel: 'Bothell, WA',
    date: '2026-12-18',
    profileLabel: "View Dr. Kirsten Spitz's profile",
    alsoProfiles: [
      {
        slug: 'dr-jared-spitz',
        name: 'Dr. Jared Spitz',
        label: "View Dr. Jared Spitz's profile",
      },
    ],
    title: 'Drs. Kirsten and Jared Spitz: Family Care in Bothell',
    description:
      'Drs. Kirsten and Jared Spitz of Apex Chiropractic in Bothell, WA talk about family care, listening to patients, and meeting families where they are.',
    intro: [
      'Drs. Kirsten and Jared Spitz run Apex Chiropractic in Bothell, Washington. They are a husband and wife team, and the practice serves pregnancy, kids, and whole families.',
      'Dr. Kirsten grew up in a family of chiropractors. Her brother is Dr. Jason Kramer in Dallas, and she moved back to the Pacific Northwest to bring that care home. Dr. Jared found chiropractic after an injury led him to a chiropractor on the ground floor of his apartment complex. He kept asking questions until he decided to become a chiropractor.',
    ],
    covers: [
      'A family practice for pregnancy, kids, and parents',
      'Dr. Kirsten growing up among chiropractors',
      'How an injury led Dr. Jared into chiropractic',
      'Listening to a family story, including pregnancy, birth, and early stress',
      'Staying flexible for families, including visits after hours',
    ],
    takeaways: [
      {
        heading: 'The body does the work',
        quote: "really your body's doing the work",
      },
      {
        heading: 'Bringing care home',
        quote: "And it's really fun to kind of bring that community home.",
      },
      {
        heading: 'Start by empowering the patient',
        quote: 'How can I empower you?',
      },
      {
        heading: 'Serving means meeting people',
        quote: "At the end of the day, if you're in a position where you're serving people, it's about meeting them.",
      },
      {
        heading: 'Putting a family story together',
        quote: "I've never had someone put those pieces together",
      },
    ],
    about: [
      'They listen to a family\'s full story, including pregnancy, birth, and early stress, and they will see new patients after hours when a family needs that. Moms, babies, and dads are in the office together.',
      'Dr. Kirsten Spitz\'s NeuroChiro profile is the main listing for Apex Chiropractic. Dr. Jared Spitz has his own profile as well. Both list how to request a visit.',
      'If you are near Bothell and want a family practice, watch the interview, then open their profiles.',
    ],
  },
  {
    slug: 'vivek-soham-san-diego',
    episodeId: 'ep-034',
    citySlug: 'san-diego-ca',
    cityLabel: 'San Diego, CA',
    date: '2026-12-18',
    alsoProfiles: [
      {
        slug: 'dr-vivek-soham-carlsbad',
        name: 'Dr. Vivek Soham',
        label: 'View the Carlsbad office',
      },
    ],
    title: 'Dr. Vivek Soham: Chiropractor in San Diego, CA',
    description:
      'Dr. Vivek Soham of Origin Modern Health & Wellness in San Diego talks about tonal care, listening to patients, and a body that is smarter than the doctor.',
    intro: [
      'Dr. Vivek Soham leads Origin Modern Health & Wellness in Ocean Beach, San Diego, and he also sees patients at a Carlsbad office. He decided on chiropractic around age nine, after watching a chiropractor help his mother after an accident.',
      'He blends Eastern philosophy with an objective, scientific tonal approach. A mentor taught him that the body is smarter than the doctor. In this NeuroChiro Spotlight interview he talks about listening to each patient, communicating with integrity, accepting only patients he believes the office can help, and encouraging patients to keep asking questions.',
    ],
    covers: [
      'Choosing chiropractic as a child',
      'Eastern philosophy next to a scientific tonal approach',
      'A mentor\'s lesson that the body is smarter than the doctor',
      'Listening to patients and speaking with integrity',
      'Why he wants patients to keep asking questions',
    ],
    takeaways: [
      {
        heading: 'The body is smarter than the doctor',
        quote: 'Your body is smarter than I am.',
      },
      {
        heading: 'Listen to the person in front of you',
        quote: 'through clinical experience, through research, but listening to the person.',
      },
      {
        heading: 'Communicate with integrity',
        quote: 'When you communicate, you communicate with integrity.',
      },
      {
        heading: 'A tonal approach that stays objective',
        quote: "It's that tonal approach but very scientific and objective.",
      },
      {
        heading: 'Ask the question',
        quote: "So if you don't ask the question, you don't get the answer.",
      },
    ],
    about: [
      'Origin Modern Health & Wellness has offices in Ocean Beach and Carlsbad. His San Diego NeuroChiro profile and his Carlsbad profile both list how to request a visit.',
      'If you are in San Diego and want to hear how he explains tonal care, watch the interview first.',
    ],
  },
  {
    slug: 'ashley-deboer-scottsdale-az',
    episodeId: 'ep-030',
    episodeNumber: 30,
    videoUrl: 'https://www.youtube.com/embed/LkkuZIRR3bo',
    publishedAt: '2026-12-04T16:17:44Z',
    duration: 'PT25M5S',
    citySlug: 'scottsdale-az',
    cityLabel: 'Scottsdale, AZ',
    title: 'Dr. Ashley DeBoer: Chiropractor in Scottsdale, AZ',
    description:
      'Dr. Ashley DeBoer of reluume in Scottsdale, AZ shares how she found chiropractic, why she cares for moms and babies, and what becoming a mother taught her.',
    intro: [
      'Dr. Ashley DeBoer practices at reluume in Scottsdale, Arizona. She went to chiropractic school in Southern California, started her first practice there, then moved to Colorado before landing in Arizona.',
      'In this NeuroChiro Spotlight interview she explains how she chose chiropractic, why she focuses on moms and babies, and how becoming a mother changed the support she offers families. She describes this practice as the vision she had always wanted: a restart, with room to keep changing and evolving.',
    ],
    covers: [
      'How she chose chiropractic in school',
      'Why she focuses on moms and babies',
      'What becoming a mother taught her about supporting families',
      'How she sees a family nervous system move together',
    ],
    takeaways: [
      {
        heading: 'She knew she wanted to help people',
        quote: 'I knew probably in high school that I did want to help people',
      },
      {
        heading: 'Why chiropractic fit',
        quote: 'fell in love with the idea of being able to help people',
      },
      {
        heading: 'The patients she wanted to see',
        quote: 'I wanted to see mainly moms and babies.',
      },
      {
        heading: 'Grace for new mothers',
        quote: 'it just has allowed me as a practitioner to have a lot, a lot of grace during that time.',
      },
      {
        heading: 'Asking for help is part of the care',
        quote: "it's okay to ask for help and to find support, that you don't have to do it alone.",
      },
      {
        heading: 'A family moves together',
        quote: 'My nervous system energy can affect theirs, and vice versa.',
      },
    ],
    about: [
      'Dr. DeBoer is Webster Technique trained and an IBCLC. She earned her Doctor of Chiropractic degree from Cleveland Chiropractic College in Los Angeles in 2009, and she practices at reluume in Scottsdale, Arizona. Her NeuroChiro profile lists the office and how to request a visit.',
      'If you are in or near Scottsdale and want a chiropractor who cares for moms, babies, and families, start with her profile.',
    ],
    guest: {
      doctorName: 'Dr. Ashley DeBoer',
      doctorSlug: 'dr-ashley-deboer',
      clinicName: 'reluume',
      city: 'Scottsdale',
      state: 'AZ',
      image: 'https://www.neurochiro.co/api/og/profile?slug=dr-ashley-deboer&format=landscape',
    },
  },
  {
    slug: 'jason-kramer-dallas-tx',
    episodeId: 'ep-037',
    citySlug: 'dallas-tx',
    cityLabel: 'Dallas, TX',
    title: 'Dr. Jason Kramer: Chiropractor in Dallas, TX',
    description:
      'Dr. Jason Kramer of Revolution Chiropractic in Dallas, TX shares how he found chiropractic and why a first visit starts by getting to know patients.',
    intro: [
      'Dr. Jason Kramer opened Revolution Chiropractic in Dallas, Texas in 2011. A car accident in undergrad is what first sent him to a chiropractor, at a time when he thought the work was only for aches and pains.',
      'In this NeuroChiro Spotlight interview he explains the conversation that changed his plans, what it took to open in a city where he knew almost no one, and why a visit starts with a tour and a full history.',
    ],
    covers: [
      'A fifth grade teacher who told him helping people did not have to mean teaching',
      'The chiropractor who asked him to shadow for a couple of hours',
      'Opening a practice by getting out and meeting people',
      'Why the first visit starts with a tour, the team, and a full history',
    ],
    takeaways: [
      {
        heading: 'A teacher pointed him toward helping people',
        quote: 'if the reason you wanna be a teacher is to help people, then there are other things you can do.',
      },
      {
        heading: 'The sentence that changed his plans',
        quote: 'if you really wanna make a difference, you gotta be a chiropractor.',
      },
      {
        heading: 'How he understands the work',
        quote: "the chiropractor's job is to remove the interference and get out of the way.",
      },
      {
        heading: 'Starting where he did not know anyone',
        quote: 'you gotta get out there and start meeting people.',
      },
      {
        heading: 'An office that feels like home',
        quote: 'we want you to feel at home.',
      },
      {
        heading: 'The nervous system comes first',
        quote: 'the nervous system controls and coordinates every single part of your body',
      },
    ],
    about: [
      'Dr. Kramer practices at Revolution Chiropractic in Dallas, Texas. He comes from a large family, with five siblings, and he talks about connection as part of how the office serves patients.',
      'His NeuroChiro profile lists the office and how to request a visit. If you are in or near Dallas, start with his profile and read this interview.',
    ],
    guest: {
      doctorName: 'Dr. Jason Kramer',
      doctorSlug: 'jason-kramer-mwefqqs9',
      clinicName: 'Revolution Chiropractic',
      city: 'Dallas',
      state: 'TX',
      image: 'https://www.neurochiro.co/api/og/profile?slug=jason-kramer-mwefqqs9&format=landscape',
    },
  },
  {
    slug: 'michael-rouskas-fairfield-nj',
    episodeId: 'ep-036',
    citySlug: 'fairfield-nj',
    cityLabel: 'Fairfield, NJ',
    title: 'Dr. Michael Rouskas: Chiropractor in Fairfield, NJ',
    description:
      'Dr. Michael Rouskas of Rouskas Family Chiropractic in Fairfield, NJ shares how lacrosse led him to chiropractic and how he explains the nervous system.',
    intro: [
      'Dr. Michael Rouskas practices at Rouskas Family Chiropractic in Fairfield, New Jersey. Lacrosse is what first brought him to a chiropractor. He describes the sport as physical, and injuries in high school and college are how he walked in the door.',
      'In this NeuroChiro Spotlight interview he explains how that experience widened his view of the body, how he describes the nervous system as input, processing, and output, and what it means to practice a few minutes from where he grew up.',
    ],
    covers: [
      'How lacrosse injuries introduced him to chiropractic',
      'Looking for a small edge outside the gym',
      'How he explains the nervous system to new patients',
      'Opening a practice close to where he grew up',
    ],
    takeaways: [
      {
        heading: 'How he first found chiropractic',
        quote: 'that kind of led me to chiropractic.',
      },
      {
        heading: 'Looking for a small edge',
        quote: 'if it was even a 1% increase chance, I was gonna do it.',
      },
      {
        heading: 'How he explains the nervous system',
        quote: "there's an input, then there's your brain processing, and then that creates the output.",
      },
      {
        heading: 'Changing the input',
        quote: 'we can feed a different input to the body.',
      },
      {
        heading: 'The practice he wanted',
        quote: 'the goal was to have my own practice.',
      },
      {
        heading: 'Five minutes from home',
        quote: "it's literally five minutes down from where I grew up",
      },
    ],
    about: [
      'Rouskas Family Chiropractic is in Fairfield, New Jersey. Dr. Rouskas describes the office as about five minutes from where he grew up, close to his family and the people he knew from sports and school.',
      'His NeuroChiro profile lists the office and how to request a visit. If you are in or near Fairfield, start with his profile and read this interview.',
    ],
    guest: {
      doctorName: 'Dr. Michael Rouskas',
      doctorSlug: 'michael-rouskas',
      clinicName: 'Rouskas Family Chiropractic',
      city: 'Fairfield',
      state: 'NJ',
      image: 'https://www.neurochiro.co/api/og/profile?slug=michael-rouskas&format=landscape',
    },
  },
  {
    slug: 'nichole-lykens-winchester-va',
    episodeId: 'ep-035',
    citySlug: 'winchester-va',
    cityLabel: 'Winchester, VA',
    title: 'Dr. Nichole Lykens: Chiropractor in Winchester, VA',
    description:
      'Dr. Nichole Lykens of Lykens Chiropractic in Winchester, VA talks about growing up around chiropractic and giving patients one step at a time.',
    intro: [
      'Dr. Nichole Lykens practices at Lykens Chiropractic in Winchester, Virginia. Her NeuroChiro profile also calls her Dr. Nicki. She grew up going to a chiropractor the way other kids went to the dentist, and she spent time in chiropractic offices long before school.',
      'In this NeuroChiro Spotlight interview she explains the conversation that made chiropractic the path, what 25 years in Virginia has looked like, and why she gives patients one change at a time. She has been out of school for 27 years. Her first two years were in Pennsylvania, and then she moved to Virginia.',
    ],
    covers: [
      'Growing up around chiropractic',
      'The conversation with Dr. Gary Castile that set her path',
      'Patients who have stayed for decades, including families now in a third and fourth generation',
      'Giving patients one step at a time, and why she keeps learning',
    ],
    takeaways: [
      {
        heading: 'Chiropractic was familiar from childhood',
        quote: 'I was blessed to be around chiropractic my entire life.',
      },
      {
        heading: 'The moment the path was clear',
        quote: 'this is exactly what I want to do.',
      },
      {
        heading: 'One step at a time',
        quote: 'I give them one thing at a time and not overwhelm them.',
      },
      {
        heading: 'She says so when she does not know',
        quote: "if I don't have the answer I'm straight honest",
      },
      {
        heading: 'She has to be well to keep serving',
        quote: "if I don't take care of myself, I can't be here to serve.",
      },
      {
        heading: 'Still learning after decades in practice',
        quote: "to leave school assuming you've already learned everything you can learn is so narrow-minded.",
      },
    ],
    about: [
      'Dr. Lykens has practiced in Winchester for 25 years, after two years in Pennsylvania, and she has been out of school for 27 years. She is now adjusting third and fourth generation family members, and she still sees patients from her first year in practice.',
      'Her NeuroChiro profile lists the office and how to request a visit. If you are in or near Winchester, start with her profile and read this interview.',
    ],
    guest: {
      doctorName: 'Dr. Nichole Lykens',
      doctorSlug: 'dr-nichole-lykens',
      clinicName: 'Lykens Chiropractic',
      city: 'Winchester',
      state: 'VA',
      image: 'https://www.neurochiro.co/api/og/profile?slug=dr-nichole-lykens&format=landscape',
    },
  },
  {
    slug: 'rachel-babbitt-annie-bishop-grand-rapids-mi',
    episodeId: 'ep-039',
    citySlug: 'grand-rapids-mi',
    cityLabel: 'Grand Rapids, MI',
    profileLabel: "View Rise Wellness Chiropractic's profile",
    title: 'Dr. Rachel Babbitt and Dr. Annie Bishop: Grand Rapids, MI',
    description:
      'NeuroChiro Spotlight interview with Dr. Rachel Babbitt and Dr. Annie Bishop of Rise Wellness Chiropractic in Grand Rapids, MI on family care, pregnancy, and home visits.',
    date: '2027-01-01',
    videoUrl: 'https://www.youtube.com/embed/apOsH0Wp_KM',
    publishedAt: '2026-12-04T12:00:00Z',
    episodeNumber: 39,
    duration: 'PT32M2S',
    guest: {
      doctorName: 'Dr. Rachel Babbitt & Dr. Annie Bishop',
      doctorSlug: 'rise-wellness-chiropractic',
      clinicName: 'Rise Wellness Chiropractic',
      city: 'Grand Rapids',
      state: 'MI',
      image:
        'https://gddapefwrmucimpdhjrz.supabase.co/storage/v1/object/public/clinic-photos/5146136d-ab67-47d1-9359-d22f972b65c8/1793899094308.jpg',
    },
    intro: [
      'Dr. Rachel Babbitt and Dr. Annie Bishop run Rise Wellness Chiropractic in Grand Rapids, Michigan, an office built around families, pregnancy, and kids.',
      'In this NeuroChiro Spotlight interview they share how they each found chiropractic, why Rise offers home visits after a baby arrives, and what a visit to their office looks like.',
    ],
    covers: [
      "How a childhood chiropractor and a friendship with Dr. Rachel's younger sister led Dr. Annie to Life University",
      'How being pregnant with twins led Dr. Rachel to build a local resource network for expecting moms',
      'Why they make home visits for new moms and babies',
      'An open adjusting office with a kids table in the toy area',
      'Why they compare care to a workout routine',
    ],
    takeaways: [
      {
        heading: 'Why chiropractic clicked',
        quote: 'the vitalistic philosophy really landed with me',
      },
      {
        heading: 'A resource network for expecting moms',
        quote: 'we grew like a resource network',
      },
      {
        heading: 'Why they make home visits',
        quote: 'We care about these moms.',
      },
      {
        heading: 'An office built for families',
        quote: 'we set our office up for families',
      },
      {
        heading: 'How they adjust',
        quote: "it's all really gentle and specific",
      },
      {
        heading: 'Why care is a routine, not a one-time visit',
        quote: "one adjustment is pretty incredible but it's like doing one workout",
      },
    ],
    about: [
      "Dr. Rachel was running an office in Grand Rapids when Dr. Annie came to intern with her. They opened Rise Wellness Chiropractic together when Dr. Rachel's twins were six months old, to focus on families, pregnancy, and kids.",
      'The office uses open adjusting with a kids adjusting table in the toy area, and starts with a nervous system scan before care begins. If you live in or near Grand Rapids, start with their profile and watch the full interview.',
    ],
  },
]

export function getSpotlightArticle(slug: string): SpotlightArticle | undefined {
  return spotlightArticles.find((article) => article.slug === slug)
}

export function getSpotlightArticleByEpisodeId(episodeId: string): SpotlightArticle | undefined {
  return spotlightArticles.find((article) => article.episodeId === episodeId)
}

export function episodeForArticle(article: SpotlightArticle): SpotlightEpisode | undefined {
  if (!article.episodeId) return undefined
  const episode = spotlightEpisodes.find((ep) => ep.id === article.episodeId)
  if (!episode) {
    if (article.videoUrl || article.guest) return undefined
    throw new Error(`No Spotlight episode ${article.episodeId} for article ${article.slug}`)
  }
  return episode
}

export type SpotlightSubject = {
  doctorName: string
  doctorSlug: string
  clinicName: string
  city: string
  state: string
  episodeNumber: number | null
  videoUrl: string | null
  image: string | null
  publishedAt: string | null
  duration: string | null
}

function youtubeThumbnail(videoUrl: string | null): string | null {
  const id = videoUrl ? youTubeId(videoUrl) : ''
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null
}

/** Doctor, clinic, and video for a page. A published episode supplies the video. */
export function subjectForArticle(article: SpotlightArticle): SpotlightSubject {
  const episode = episodeForArticle(article)
  if (episode) {
    return {
      doctorName: episode.doctorName,
      doctorSlug: episode.doctorSlug,
      clinicName: episode.clinicName,
      city: episode.city,
      state: episode.state,
      episodeNumber: episode.episodeNumber,
      videoUrl: episode.videoUrl,
      image: episode.thumbnail,
      publishedAt: episode.publishedAt,
      duration: article.duration ?? null,
    }
  }

  const videoUrl = article.videoUrl ?? null
  const doctor = article.guest
  if (!doctor) throw new Error(`Article ${article.slug} needs an episodeId or a guest`)
  return {
    doctorName: doctor.doctorName,
    doctorSlug: doctor.doctorSlug,
    clinicName: doctor.clinicName,
    city: doctor.city,
    state: doctor.state,
    episodeNumber: article.episodeNumber ?? null,
    videoUrl,
    image: youtubeThumbnail(videoUrl) ?? doctor.image ?? null,
    publishedAt: article.publishedAt ?? null,
    duration: article.duration ?? null,
  }
}

/** https://www.youtube.com/embed/<id>?rel=0 to the bare id. */
export function youTubeId(videoUrl: string): string {
  const match = videoUrl.match(/\/embed\/([a-zA-Z0-9_-]+)/)
  return match ? match[1] : ''
}

export function spotlightArticleUrl(slug: string): string {
  return `https://www.neurochiro.co/spotlight/${slug}`
}
