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
]

export function getSpotlightArticle(slug: string): SpotlightArticle | undefined {
  return spotlightArticles.find((article) => article.slug === slug)
}

export function getSpotlightArticleByEpisodeId(episodeId: string): SpotlightArticle | undefined {
  return spotlightArticles.find((article) => article.episodeId === episodeId)
}

export function episodeForArticle(article: SpotlightArticle): SpotlightEpisode {
  const episode = spotlightEpisodes.find((ep) => ep.id === article.episodeId)
  if (!episode) throw new Error(`No Spotlight episode ${article.episodeId} for article ${article.slug}`)
  return episode
}

/** https://www.youtube.com/embed/<id>?rel=0 to the bare id. */
export function youTubeId(videoUrl: string): string {
  const match = videoUrl.match(/\/embed\/([a-zA-Z0-9_-]+)/)
  return match ? match[1] : ''
}

export function spotlightArticleUrl(slug: string): string {
  return `https://www.neurochiro.co/spotlight/${slug}`
}
