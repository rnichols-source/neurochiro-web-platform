export interface SpotlightEpisode {
  id: string;
  doctorName: string;
  doctorSlug: string;
  clinicName: string;
  city: string;
  state: string;
  videoUrl: string;
  thumbnail: string;
  quote: string;
  description: string;
  episodeNumber: number;
  publishedAt: string;
  /** Extra directory slugs that show this episode (co-owners, second locations). */
  alsoDoctorSlugs?: string[];
  /** Homepage "Meet the doctors" prefers these episodes. */
  patientFacing?: boolean;
}

export function getYouTubeThumbnail(videoUrl: string): string {
  const match = videoUrl.match(/\/embed\/([a-zA-Z0-9_-]+)/);
  const videoId = match ? match[1] : "";
  if (!videoId) return "";
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export const spotlightEpisodes: SpotlightEpisode[] = [
  {
    id: "ep-001",
    doctorName: "Dr. Jordan Wolff",
    doctorSlug: "jordan-wolff",
    clinicName: "Sutton Place Chiropractic",
    city: "New York City",
    state: "NY",
    videoUrl: "https://www.youtube.com/embed/brqOe37KgTU",
    thumbnail: "https://img.youtube.com/vi/brqOe37KgTU/hqdefault.jpg",
    quote: "I was adjusted the day I was born. I've never not known what it feels like to be under chiropractic care.",
    description:
      "Dr. Jordan Wolff is a second-generation chiropractor practicing in the same Midtown Manhattan office his father opened 40 years ago. Adjusted from birth, he shares why chiropractic is a way of life — not just pain relief. He talks about real patient transformations happening daily, why every pregnant woman and baby should be adjusted, and the full-circle moment of adjusting his daughter in the delivery room.",
    episodeNumber: 1,
    publishedAt: "2026-04-23T12:00:00Z",
  },
  {
    id: "ep-002",
    doctorName: "Dr. Kara Zuleg",
    doctorSlug: "kara-zuleg",
    clinicName: "Hand in Hand Chiropractic",
    city: "Mendham",
    state: "NJ",
    videoUrl: "https://www.youtube.com/embed/fx69gKEZ-y0",
    thumbnail: "https://img.youtube.com/vi/fx69gKEZ-y0/hqdefault.jpg",
    quote:
      "I received my first adjustment at just two weeks old. I've been under chiropractic care my entire life.",
    description:
      "Dr. Kara Zuleg is a second-generation chiropractic patient turned doctor, adjusted since she was just two weeks old. She opened Hand in Hand Chiropractic in Mendham, New Jersey to serve the families in her community with nervous system-based care. She shares how growing up under chiropractic shaped her path, why she's passionate about prenatal and pediatric adjustments, and what it means to walk alongside families on their health journey.",
    episodeNumber: 2,
    publishedAt: "2026-04-30T12:00:00Z",
  },
  {
    id: "ep-003",
    doctorName: "Dr. Matt Lawrence",
    doctorSlug: "matthew-lawrence",
    clinicName: "AlignLife",
    city: "Cary",
    state: "NC",
    videoUrl: "https://www.youtube.com/embed/yH8wrzxt-lI",
    thumbnail: "https://img.youtube.com/vi/yH8wrzxt-lI/hqdefault.jpg",
    quote:
      "My journey into chiropractic started as a teenager when I was dealing with my own back injury. That experience changed everything.",
    description:
      "Dr. Matt Lawrence is the owner of AlignLife Preston in Cary, North Carolina, where he helps families get to the root cause of their health problems through structural restoration, functional nutrition, and neurofunctional care. A graduate of Life University, Dr. Matt shares his personal story of how a teenage back injury led him to chiropractic, why he goes beyond symptom relief to find the real issue, and how he uses x-rays, labs, and nutrition alongside adjustments to serve the whole family.",
    episodeNumber: 3,
    publishedAt: "2026-05-01T12:00:00Z",
  },
  {
    id: "ep-004",
    doctorName: "Dr. Maryanne Shiozawa",
    doctorSlug: "maryanne-shiozawa",
    clinicName: "Shiozawa Wellness",
    city: "London",
    state: "UK",
    videoUrl: "https://www.youtube.com/embed/2ftGcUjed4I?rel=0",
    thumbnail: "https://img.youtube.com/vi/2ftGcUjed4I/maxresdefault.jpg",
    quote:
      "The more I do this, the more I want and the more I learn. And the less I feel like I know. That's a level of mastery.",
    description:
      "Dr. Maryanne Shiozawa is a NetworkSpinal practitioner based in London — and the first NeuroChiro member in the UK. With nearly 30 years in practice, she shares a powerful story of a single mother who went from bedridden and planning to end her life to completely transforming her health through chiropractic care. Dr. Maryanne talks about why chiropractic is rooted in salutogenesis, how she tests primitive reflexes and brain function in children, and why parents should trust their intuition when something feels off with their child.",
    episodeNumber: 4,
    publishedAt: "2026-05-04T12:00:00Z",
  },
  {
    id: "ep-005",
    doctorName: "Dr. Haley Turpin",
    doctorSlug: "haley-turpin",
    clinicName: "Blue Oak Family Chiropractic",
    city: "Broomfield",
    state: "CO",
    videoUrl: "https://www.youtube.com/embed/-GW1c3mayFA",
    thumbnail: "https://img.youtube.com/vi/-GW1c3mayFA/hqdefault.jpg",
    quote:
      "For the first time in my life, someone with so much confidence said the body was designed to heal. And not just from sports injuries. I was like, why have I never heard this before?",
    description:
      "Dr. Haley Turpin is the owner of Blue Oak Family Chiropractic in Broomfield, Colorado, located between Denver and Boulder. She shares how losing her mom to suicide led her to discover chiropractic and the body's innate ability to heal. Dr. Haley tells the story of an 8-year-old patient who came in for bedwetting and ended up eating a cookie at a birthday party with no stomach issues for the first time. With over 5 years in practice and one year owning her own clinic, she leads with curiosity and believes the adjustment starts when you walk out the door.",
    episodeNumber: 5,
    publishedAt: "2026-09-09T12:00:00Z",
  },
  {
    id: "ep-006",
    doctorName: "Dr. Ryan Maxwell",
    doctorSlug: "ryan-maxwell",
    clinicName: "Silver Lining Chiropractic",
    city: "Park Ridge",
    state: "IL",
    videoUrl: "https://www.youtube.com/embed/naF6AlnXNvI",
    thumbnail: "https://img.youtube.com/vi/naF6AlnXNvI/hqdefault.jpg",
    quote:
      "Somebody needs to stop this. Our kids are growing up sicker than ever. Somebody needs to get ahead of it rather than behind it.",
    description:
      "Dr. Ryan Maxwell is the owner of Silver Lining Chiropractic in Park Ridge, Illinois, just outside Chicago. A former college baseball player at Monmouth, he discovered chiropractic after an ankle injury that PT couldn't fully resolve. He opened his practice in November 2020 and has built a 3-doctor team with nearly 400 five-star Google reviews and Best Chiropractor of Park Ridge four years running. With 60% of his patients being pediatric and prenatal, Dr. Ryan shares why birth is one of the most stressful events on a baby's nervous system, how INSiGHT scans change the conversation with families, and why he's on a mission to make kids healthier than ever.",
    episodeNumber: 6,
    patientFacing: true,
    publishedAt: "2026-09-15T12:00:00Z",
  },
  {
    id: "ep-007",
    doctorName: "Dr. Brittany Perez",
    doctorSlug: "brittany-perez",
    clinicName: "AlignLife Wellington",
    city: "Wellington",
    state: "FL",
    videoUrl: "https://www.youtube.com/embed/4xwERaHW3WQ",
    thumbnail: "https://img.youtube.com/vi/4xwERaHW3WQ/hqdefault.jpg",
    quote:
      "You can't medicate your way out of something you behaved your way into.",
    description:
      "Dr. Brittany Perez is the owner of AlignLife Wellington in Wellington, Florida. Her journey into chiropractic started through CrossFit, where she discovered that the nervous system was the biggest piece of health and recovery. Now with four years in practice, she shares powerful patient stories, including a woman with a full spinal fusion who found a way to tell her family she loves coming to the office, and an older patient who walked in with a cane and started swinging it on the way out. Dr. Brittany talks about why chiropractors are educators above all things, why healing is a \"done with you\" process, and how she built her office to feel like a community, not a doctor's office.",
    episodeNumber: 7,
    publishedAt: "2026-09-17T12:00:00Z",
  },
  {
    id: "ep-008",
    doctorName: "Dr. Frank Kaden",
    doctorSlug: "dr-frank-kaden",
    clinicName: "Frank E. Kaden, D.C. Chiropractic",
    city: "Redondo Beach",
    state: "CA",
    videoUrl: "https://www.youtube.com/embed/DdUSc6iR68w",
    thumbnail: "https://img.youtube.com/vi/DdUSc6iR68w/hqdefault.jpg",
    quote:
      "I have never cured anybody of anything. But I have given their bodies the opportunity to cure themselves.",
    description:
      "Dr. Frank Kaden has been in practice for 28 years in Redondo Beach, California. A competitive swimmer for 20 years, he discovered chiropractic when a teammate's shoulder injury was resolved without surgery. Now a certified instructor in Zone Technique, one of only 20 in the world, Dr. Kaden shares what drew him to this approach, how it changed his own health, and why he believes the body's natural state is health. After 28 years, he says chiropractic is not a job, it is a calling.",
    episodeNumber: 8,
    publishedAt: "2026-09-17T12:00:00Z",
  },
  {
    id: "ep-009",
    doctorName: "Dr. Alisha Davis",
    doctorSlug: "dr-alisha-davis",
    clinicName: "Davis Family Chiropractic",
    city: "Raleigh",
    state: "NC",
    videoUrl: "https://www.youtube.com/embed/u6Zaqn8NXFo",
    thumbnail: "https://img.youtube.com/vi/u6Zaqn8NXFo/hqdefault.jpg",
    quote:
      "I love having a child's nervous system in my hands to be able to impact their life from birth on.",
    description:
      "Dr. Alisha Davis has been in practice for 28 years at Davis Family Chiropractic in Raleigh, North Carolina. A second-generation chiropractor with her dad and sister both in the profession, she earned her ICPA Diplomate in Pediatrics after her own son was diagnosed with sensory processing disorder, becoming one of only four in the state. She shares the story of a patient who lost his job and marriage to vertigo before chiropractic care turned his life around, why only 10% of the nervous system feels pain, and her full-circle vision of one day adjusting babies she cared for through pregnancy and into parenthood.",
    episodeNumber: 9,
    publishedAt: "2026-09-25T12:00:00Z",
  },
  {
    id: "ep-010",
    doctorName: "Dr. Johnny Cooper",
    doctorSlug: "dr-johnny-cooper",
    clinicName: "Resilient Chiropractic",
    city: "Altamonte Springs",
    state: "FL",
    videoUrl: "https://www.youtube.com/embed/R_EUBVAs4tw",
    thumbnail: "https://img.youtube.com/vi/R_EUBVAs4tw/hqdefault.jpg",
    quote:
      "When I learned that chiropractic is about healing the body naturally, I was like, this is what I want to do.",
    description:
      "Dr. Johnny Cooper is the owner of Resilient Chiropractic in Altamonte Springs, Florida, about 20 minutes north of Orlando. A Palmer College graduate, he discovered chiropractic through a high school shadowing assignment where he unknowingly ended up in the office of a distant relative, who later presented his diploma at graduation. Dr. Cooper practices Gonstead Technique using nervoscope instrumentation and x-ray analysis. He shares the story of a nonverbal 9-year-old who went three days without Miralax after a single adjustment, and why chiropractic is about helping the body function better now and for the future.",
    episodeNumber: 10,
    publishedAt: "2026-09-26T12:00:00Z",
  },
  {
    id: "ep-011",
    doctorName: "Dr. Danika Phillips",
    doctorSlug: "danika-phillips",
    clinicName: "Fika Chiropractic",
    city: "Oakland",
    state: "CA",
    videoUrl: "https://www.youtube.com/embed/YJ0rWIw15R4",
    thumbnail: "https://img.youtube.com/vi/YJ0rWIw15R4/hqdefault.jpg",
    quote:
      "I heard 'I love you' in my office for the very first time to mom. That always melts my heart.",
    description:
      "Dr. Danika Phillips is the founder of Fika Chiropractic in Oakland, California. A former Canadian hockey player, she experienced a complete health breakdown during chiropractic school that forced her to step away for a quarter. That crisis led her to nervous system focused care and changed everything about how she practices. Now specializing in pediatric and prenatal care, she shares the story of her first complex pediatric case, an autistic child who slept through the night after one adjustment, a child who said 'I love you' for the first time in her office, and why Fika means taking a pause from your day to focus on your health.",
    episodeNumber: 11,
    patientFacing: true,
    publishedAt: "2026-10-07T12:00:00Z",
  },
  {
    id: "ep-012",
    doctorName: "Dr. Devin DiCenzo",
    doctorSlug: "dr-devin-dicenzo",
    clinicName: "Lighthouse Family Chiropractic",
    city: "Mount Pleasant",
    state: "SC",
    videoUrl: "https://www.youtube.com/embed/_341ojIYcT8",
    thumbnail: "https://img.youtube.com/vi/_341ojIYcT8/hqdefault.jpg",
    quote:
      "Don't stop chiropractic. — A nonverbal child's message to his mom after learning to communicate through a spelling program.",
    description:
      "Dr. Devin DiCenzo is the founder of Lighthouse Family Chiropractic in Mount Pleasant, South Carolina, just outside Charleston. A Life University graduate and PX Doc, he specializes in pediatric and family nervous system care with a focus on neurodevelopmental cases including autism, ADHD, seizures, and sensory processing disorders. He shares the story of Declan, a nonverbal autistic child who now communicates and told his mom not to stop chiropractic, a child with grand mal seizures who is 8 months seizure-free, and why adults are just big kids who need the same care.",
    episodeNumber: 12,
    patientFacing: true,
    publishedAt: "2026-10-08T12:00:00Z",
  },
  {
    id: "ep-013",
    doctorName: "Dr. Roger Brady",
    doctorSlug: "roger-brady",
    clinicName: "Optimal Life Chiropractic",
    city: "Oakdale",
    state: "MN",
    videoUrl: "https://www.youtube.com/embed/uZAnAzkCCs0",
    thumbnail: "https://img.youtube.com/vi/uZAnAzkCCs0/hqdefault.jpg",
    quote: "No Gimmicks. Just Honest Care.",
    description:
      "Dr. Roger Brady is the founder of Optimal Life Chiropractic in Oakdale, Minnesota, a family practice focused on pediatric, prenatal, and infant care. A Cleveland University graduate, he practices Torque Release Technique and looks at the whole nervous system, including cranial care. He shares how a bad first chiropractic visit at 12 shaped the way he practices today — assess first, every time — the clinic visit that made him want to be a neurologically focused chiropractor, why having kids of his own changed his heart and his practice, and his family's journey with their daughter's mouth breathing that led him into cranial work.",
    episodeNumber: 13,
    publishedAt: "2026-10-09T12:00:00Z",
  },
  {
    id: "ep-014",
    doctorName: "Dr. Andrew Burd",
    doctorSlug: "andrew-burd",
    clinicName: "The Foundry Chiropractic & Upper Cervical",
    city: "Nashville",
    state: "TN",
    videoUrl: "https://www.youtube.com/embed/1zaxVwtZTWE",
    thumbnail: "https://img.youtube.com/vi/1zaxVwtZTWE/hqdefault.jpg",
    quote: "Health Is a Rhythm",
    description:
      "Dr. Andrew Burd is the owner and clinic director of The Foundry Chiropractic & Upper Cervical in Nashville, Tennessee. A Palmer College of Chiropractic graduate, he has advanced training in Tonal Chiropractic Analysis and Tonal Pediatrics, specializes in upper cervical care, is certified in the Webster Technique, and was named the Tennessee Chiropractic Association's Rising Chiropractor of the Year. He shares how a sports injury, a music career, and a persistent chiropractor in Chicago led him back to chiropractic, what upper cervical care focuses on, how tonal work and upper cervical care fit together, what Webster care looks like at The Foundry, the story behind the name, and why he sees health as a rhythm, not a finish line.",
    episodeNumber: 14,
    publishedAt: "2026-10-10T12:00:00Z",
  },
  {
    id: "ep-015",
    doctorName: "Dr. Kaylee Conlan",
    doctorSlug: "kaylee-conlan",
    clinicName: "Salt + Light Waco",
    city: "Waco",
    state: "TX",
    videoUrl: "https://www.youtube.com/embed/LswG5y6iUfI",
    thumbnail: "https://img.youtube.com/vi/LswG5y6iUfI/hqdefault.jpg",
    quote: "Common Isn't Normal",
    description:
      "Dr. Kaylee Conlan is the founder of Salt + Light Waco in Waco, Texas, a family practice focused on pediatric, prenatal, and perinatal care and nervous system regulation. A second-generation chiropractor and ICPA member, she studied neuroscience and psychology before chiropractic school. She shares what it was like growing up adjusted by her chiropractor dad, the Dallas chiropractor she shadowed who showed her how a mom could build a practice of her own, why her office focuses on nervous system regulation rather than chasing symptoms, how Insight scans and HRV help track progress, what a gentle first visit looks like for a newborn, the verse behind the name Salt + Light, and why common doesn't have to mean normal.",
    episodeNumber: 15,
    publishedAt: "2026-10-11T12:00:00Z",
  },
  {
    id: "ep-016",
    doctorName: "Dr. Reid Doyle",
    doctorSlug: "reid-doyle",
    clinicName: "Monarch Chiropractic",
    city: "Kalispell",
    state: "MT",
    videoUrl: "https://www.youtube.com/embed/t6WhhCaYF88",
    thumbnail: "https://img.youtube.com/vi/t6WhhCaYF88/hqdefault.jpg",
    quote: "I'm here to help you do more, not do less.",
    description:
      "Dr. Reid Doyle is the chiropractor behind Monarch Chiropractic in Kalispell, Montana, where he blends upper cervical and corrective care with extremity work for families, athletes, and kids. He earned his Doctor of Chiropractic from Cleveland University–Kansas City and is Webster Technique certified. He shares how a doctor's \"so what\" about his grandmother's pain meds pulled him away from pharmacy school and toward chiropractic, the mission trip to El Salvador that showed him what's possible, what it's like building a nervous system practice in a small Montana town, the bull elk behind the name Monarch, what a first visit and day-two report of findings look like, and why a big guy can still have the gentlest touch.",
    episodeNumber: 16,
    publishedAt: "2026-10-12T12:00:00Z",
  },
  {
    id: "ep-017",
    doctorName: "Dr. Alex Lee",
    doctorSlug: "alex-lee",
    clinicName: "Circadian Chiropractic & Sport",
    city: "Sarasota",
    state: "FL",
    videoUrl: "https://www.youtube.com/embed/5l3AXiHf2wk",
    thumbnail: "https://img.youtube.com/vi/5l3AXiHf2wk/hqdefault.jpg",
    quote: "Be a Chiropractor",
    description:
      "Dr. Alex Lee is the founder of Circadian Chiropractic & Sport in Sarasota, Florida, serving families and athletes across Sarasota, Bradenton, and Lakewood Ranch. He earned his Doctor of Chiropractic from Life Chiropractic College West, played college baseball at Wofford, and is a NeuFit provider. He shares how an injury at the end of his college baseball career led him through ten different professionals before chiropractic finally made sense, why he walked away from a player-coach offer in Europe to go to chiropractic school, how he cares for whole families and the young athletes from nearby IMG Academy, what corrective care means in his office, the story behind the name Circadian, and his message to teens and twenty-somethings: be a chiropractor.",
    episodeNumber: 17,
    publishedAt: "2026-10-13T12:00:00Z",
  },
  {
    id: "ep-018",
    doctorName: "Dr. Anthony Cutting",
    doctorSlug: "dr-anthony-cutting",
    clinicName: "Active Chiropractic Meridian",
    city: "Meridian",
    state: "ID",
    videoUrl: "https://www.youtube.com/embed/mmeDCYPtoFk",
    thumbnail: "https://img.youtube.com/vi/mmeDCYPtoFk/hqdefault.jpg",
    quote: "There's Hope",
    description:
      "Dr. Anthony Cutting is the chiropractor behind Active Chiropractic Meridian in Meridian, Idaho, caring for families and athletes across the Treasure Valley. He earned his Doctor of Chiropractic from University of Western States in 2012, trained in Zone Technique under its founder, and uses Active Release Technique. He shares his own health journey, including losing his hearing as a teenager and later going deaf in both ears, how losing the chance to become an Air Force pilot pointed him toward chiropractic, discovering Zone Technique in 2017, his ten years in practice in Eugene, Oregon, what to expect on a first visit, adjusting his four kids since the night they were born, and his mission to show people there is hope and that life can be beautiful.",
    episodeNumber: 18,
    publishedAt: "2026-10-14T12:00:00Z",
  },
  {
    id: "ep-019",
    doctorName: "Dr. Adam Lamb",
    doctorSlug: "dr-adam-lamb",
    clinicName: "Lamb Chiropractic",
    city: "New York",
    state: "NY",
    videoUrl: "https://www.youtube.com/embed/-6pxQSNbATk",
    thumbnail: "https://img.youtube.com/vi/-6pxQSNbATk/hqdefault.jpg",
    quote: "The brain controls the body through the nervous system.",
    description:
      "Dr. Adam Lamb has practiced in Midtown Manhattan for more than 25 years at Lamb Chiropractic, near Grand Central. A Life Chiropractic College West graduate, he is Webster certified and an ICPA member, and cares for families, expecting moms, kids, and athletes with Gonstead, structural, and corrective chiropractic. He shares how a badly broken leg at 13 and a chiropractor who explained how the brain controls the body through the nervous system set him on his path, why he came home to New York, volunteering for the rescue and recovery workers at Ground Zero after 9/11 in his first year out of school, gentle care for babies and pregnancy, and what he wishes everyone understood about chiropractic.",
    episodeNumber: 19,
    publishedAt: "2026-10-15T12:00:00Z",
  },
  {
    id: "ep-020",
    doctorName: "Dr. Joseph Benne",
    doctorSlug: "joseph-benne",
    clinicName: "Atone Chiropractic",
    city: "Columbus",
    state: "OH",
    videoUrl: "https://www.youtube.com/embed/7DKnjPCZgXI",
    thumbnail: "https://img.youtube.com/vi/7DKnjPCZgXI/hqdefault.jpg",
    quote: "Bringing the brain and body to be at one.",
    description:
      "Dr. Joseph Benne is the chiropractor behind Atone Chiropractic in Columbus, Ohio, serving families in North Columbus, Westerville, Lewis Center, Powell, Dublin, and beyond. A Palmer College of Chiropractic graduate, he is Webster certified, an ICPA member, and focuses on neurologically-focused care for pregnancy, newborns, kids, and whole families. He shares how a childhood struggle with chronic ear infections in Nebraska first brought him to a chiropractor, his path from the University of Nebraska to Palmer, why he and his wife chose Columbus, opening Atone in September 2019, what the name Atone means, what a gentle adjustment looks like for babies and kids, and why he wants kids to grow up seeing life through a clear lens.",
    episodeNumber: 20,
    publishedAt: "2026-10-16T12:00:00Z",
  },
  {
    id: "ep-021",
    doctorName: "Dr. Chris Boman",
    doctorSlug: "chris-boman",
    clinicName: "Trailhead Family Chiropractic",
    city: "Murrieta",
    state: "CA",
    videoUrl: "https://www.youtube.com/embed/4xt6McSJQBw",
    thumbnail: "https://img.youtube.com/vi/4xt6McSJQBw/hqdefault.jpg",
    quote: "I wish I'd known sooner.",
    description:
      "Dr. Chris Boman founded Trailhead Family Chiropractic in Murrieta, California, to help families discover their health potential through nervous system care. He earned his Doctor of Chiropractic from Southern California University of Health Sciences and holds the Diplomate in Chiropractic Pediatrics through the ICPA, one of roughly 70 chiropractors worldwide with that credential. He is also Webster certified, with a practice focused on prenatal, pediatric, and family care. He shares how growing up under chiropractic care and a high school report set him on his path, the CalJam moment with Dr. Tony Ebel that turned his focus to kids and families, what earning his pediatric Diplomate took, why care during pregnancy and after birth matters to him, and his message to parents and chiropractors alike: trust your gut.",
    episodeNumber: 21,
    publishedAt: "2026-10-18T12:00:00Z",
  },
  {
    id: "ep-022",
    doctorName: "Dr. Taylor Cox",
    doctorSlug: "taylor-cox",
    clinicName: "Hometown Chiropractic",
    city: "Fuquay-Varina",
    state: "NC",
    videoUrl: "https://www.youtube.com/embed/Cz7g9B1kS88",
    thumbnail: "https://img.youtube.com/vi/Cz7g9B1kS88/hqdefault.jpg",
    quote: "If something still isn't right, it's time to dig deeper.",
    description:
      "Dr. Taylor Cox is the owner of Hometown Chiropractic in Fuquay-Varina, North Carolina, caring for families across Fuquay-Varina, Holly Springs, and the Raleigh area. Born in Raleigh, she graduated from UNC Charlotte and Life University. She is Webster certified through the ICPA, pediatric certified through The Pediatric Experience, a Level 1 tongue-tie and latch assessment provider, and is working toward her Diplomate through the ICPA. She shares how a CNA license at 17 and a summer working for her mom's chiropractor set her path, what mission trips to Haiti taught her about connecting with patients, why she named her practice Hometown Chiropractic, how her office uses nervous system scans to show families what is going on, and her message to parents: trust your gut.",
    episodeNumber: 22,
    publishedAt: "2026-10-20T12:00:00Z",
  },
  {
    id: "ep-023",
    doctorName: "Dr. Scott Campbell-Lloyd",
    doctorSlug: "dr-scott-campbell-lloyd",
    clinicName: "Mt Hawthorn Chiropractic",
    city: "Mount Hawthorn",
    state: "WA",
    videoUrl: "https://www.youtube.com/embed/Sk6lRASsVng",
    thumbnail: "https://img.youtube.com/vi/Sk6lRASsVng/hqdefault.jpg",
    quote: "Average isn't okay. Beige sucks. Be better.",
    description:
      "Dr. Scott Campbell-Lloyd is the chiropractor behind Mt Hawthorn Chiropractic in Mount Hawthorn, Western Australia, just outside Perth, where he practices the Gonstead approach with families, kids, and babies. He shares how he knew he wanted to be a chiropractor from the age of nine, why he believes chiropractic is specific or it's nothing, why every technique can work and the path can be different, the standard behind his motto \"average isn't okay, beige sucks, be better,\" why tummy time is about more than lifting the head, why chiropractors should be checking babies' movement patterns, and why chiropractic is for everyone even if he isn't everyone's chiropractor.",
    episodeNumber: 23,
    publishedAt: "2026-11-13T12:00:00Z",
  },
  {
    id: "ep-024",
    doctorName: "Dr. Cole Snyder",
    doctorSlug: "dr-cole-snyder",
    clinicName: "Envive Chiropractic",
    city: "Sioux Falls",
    state: "SD",
    videoUrl: "https://www.youtube.com/embed/O-jzdKTfHmQ",
    thumbnail: "https://img.youtube.com/vi/O-jzdKTfHmQ/hqdefault.jpg",
    quote: "We're healthcare, but why can't we also be hospitality?",
    description:
      "Dr. Cole Snyder leads Envive Chiropractic in downtown Sioux Falls, South Dakota, a legacy practice serving the community since 1999. A Palmer College of Chiropractic (Florida) graduate, he took over the clinic from his mentor and leads with what his team calls being a \"compassionate samurai.\" He shares how he decided to become a chiropractor in fifth grade, how shadowing and an internship turned into owning the practice, why he had to stop trying to be his mentor and learn to be himself, why healthcare can also be hospitality, why every business is a family business, and why pain is the worst party guest.",
    episodeNumber: 24,
    publishedAt: "2026-11-13T12:00:00Z",
  },
  {
    id: "ep-025",
    doctorName: "Dr. Marco Caravaggio",
    doctorSlug: "dr-marco-caravaggio",
    clinicName: "Network Family Care Center",
    city: "Markham",
    state: "ON",
    videoUrl: "https://www.youtube.com/embed/RSKu72iJa_k",
    thumbnail: "https://img.youtube.com/vi/RSKu72iJa_k/hqdefault.jpg",
    quote: "When your joints move, your brain perceives your body.",
    description:
      "Dr. Marco Caravaggio leads Network Family Care Center in Markham, Ontario, where he practices Network Spinal care with whole families. After chiropractic college he spent about 15 years in Italy, where he opened a practice in a town that had never had a chiropractor. He shares how his dad spotted his crooked legs in the driveway and took him to his first chiropractor, what Italy taught him about food and community, why his adjusting room is open, why motion keeps your brain healthy, the pyramid of learning every parent should know about, and the Wayne Dyer orange analogy he lives by.",
    episodeNumber: 25,
    publishedAt: "2026-11-11T12:00:00Z",
  },
  {
    id: "ep-026",
    doctorName: "Dr. Courtney Bolduc",
    doctorSlug: "dr-courtney-bolduc",
    clinicName: "The Cove Chiropractic",
    city: "Maitland",
    state: "FL",
    videoUrl: "https://www.youtube.com/embed/sIHFdR85JqA",
    thumbnail: "https://img.youtube.com/vi/sIHFdR85JqA/hqdefault.jpg",
    quote: "You get your teeth checked, you get your eyes checked. Just go get your nervous system checked.",
    description:
      "Dr. Courtney Bolduc leads The Cove Chiropractic in Maitland, Florida, a nervous system-centered practice for prenatal, pediatric and whole-family care. She shares how a car accident in high school and a chiropractor professor opened her eyes to what chiropractic could be, what her mom's work ethic taught her about independence, why listening to her inner voice led her to rebuild her practice on her own, how she thinks about prenatal care and the Webster technique, and why her office has a play area, a nursing nook and plenty of snacks.",
    episodeNumber: 26,
    publishedAt: "2026-11-09T12:00:00Z",
  },
  {
    id: "ep-027",
    doctorName: "Dr. Landrus Lewis",
    doctorSlug: "dr-landrus-lewis",
    clinicName: "Growing Tree Chiropractic",
    city: "Mooresville",
    state: "NC",
    videoUrl: "https://www.youtube.com/embed/KdoYUilWWnQ",
    thumbnail: "https://img.youtube.com/vi/KdoYUilWWnQ/hqdefault.jpg",
    quote: "I want you to be great on your worst day.",
    description:
      "Dr. Landrus Lewis leads Growing Tree Chiropractic in Mooresville, North Carolina, a family practice he runs with his wife serving families around Lake Norman. He shares how a college track injury and talk of exploratory surgery at 21 first brought him to a chiropractor, the question from his own chiropractor that changed his career path, why there has to be a plan of action for every person who walks in, the prayer jar in his office, why it can't be the same adjustment every time with Torque Release Technique, the meaning behind the name Growing Tree, why he is so intentional about reaching dads, and why he wants people to be great on their worst day.",
    episodeNumber: 27,
    publishedAt: "2026-11-10T12:00:00Z",
  },
  {
    id: "ep-028",
    doctorName: "Dr. Kai Bennett",
    doctorSlug: "kai-bennett",
    clinicName: "Optimal Health and Performance",
    city: "Prescott Valley",
    state: "AZ",
    videoUrl: "https://www.youtube.com/embed/jRh_ccAbbQk",
    thumbnail: "https://img.youtube.com/vi/jRh_ccAbbQk/hqdefault.jpg",
    quote: "The reset button is in the brain.",
    description:
      "Dr. Kai Bennett leads Optimal Health and Performance in Prescott Valley, Arizona, and has been in practice for 27 years. He shares how a year and a half of architecture school and summer jobs for a chiropractor led him to Palmer, his first 12 years practicing in his hometown of Flagstaff, why the inquisitive mind keeps him learning, why he calls the upper neck the fuse box to the body, how he thinks about finding and hitting the brain's reset button, and what seven years of coaching basketball and muscle activation work taught him.",
    episodeNumber: 28,
    publishedAt: "2026-11-12T12:00:00Z",
  },
  {
    id: "ep-029",
    doctorName: "Dr. Joe Pheasant",
    doctorSlug: "dr-joe-pheasant",
    clinicName: "JP Chiropractic",
    city: "Nottingham",
    state: "UK",
    videoUrl: "https://www.youtube.com/embed/RepUdR0nZaM",
    thumbnail: "https://img.youtube.com/vi/RepUdR0nZaM/hqdefault.jpg",
    quote: "Go back to basics. Go back to foundations.",
    description:
      "Dr. Joe Pheasant leads JP Chiropractic at The Wellness Shed in Nottingham, UK, caring for whole families, from babies to grandparents, plus athletes and active people. A former personal trainer and sports massage therapist with a sports science degree, he shares how a game of squash pulled him into chiropractic, how his massage background taught him to see the body as a whole, the support of his wife Joanna through five years of study, why he wants to break the idea that chiropractic is only for back pain, and his simple advice: get back to basics and keep moving.",
    episodeNumber: 29,
    publishedAt: "2026-11-15T12:00:00Z",
  },
  {
    id: "ep-030",
    doctorName: "Dr. Ashley DeBoer",
    doctorSlug: "dr-ashley-deboer",
    clinicName: "reluume",
    city: "Scottsdale",
    state: "AZ",
    videoUrl: "https://www.youtube.com/embed/LkkuZIRR3bo",
    thumbnail: "https://img.youtube.com/vi/LkkuZIRR3bo/hqdefault.jpg",
    quote: "It's okay to ask for help.",
    description:
      "Dr. Ashley DeBoer leads reluume in Scottsdale, Arizona, where she cares for moms and babies through pregnancy, birth, and the newborn season, and she is also an IBCLC lactation consultant. She shares how she went from planning to be a pediatric dentist to chiropractic, what her own emergency C-section and postpartum season taught her about supporting new moms, why asking for help is part of the process, how she built practices in California, Colorado, and Arizona and what the name reluume means to her, why she became an IBCLC, why she sees pregnancy, birth, and the newborn phase as one connected journey for the whole family, and what she wants parents to understand about lip and tongue ties.",
    episodeNumber: 30,
    publishedAt: "2026-11-25T12:00:00Z",
  },
  {
    id: "ep-031",
    doctorName: "Dr. Benjamin Martin",
    doctorSlug: "dr-benjamin-martin",
    clinicName: "Optimal Chiropractic",
    city: "Ballincollig, Cork",
    state: "Ireland",
    videoUrl: "https://www.youtube.com/embed/1UtTwYnTVmw",
    thumbnail: "https://img.youtube.com/vi/1UtTwYnTVmw/hqdefault.jpg",
    quote: "The nervous system is controlling everything.",
    description:
      "Dr. Benjamin Martin has served families at Optimal Chiropractic in Ballincollig, Co. Cork, Ireland for over 24 years, and in 2025 he became President of the Chiropractic Association of Ireland. He shares how a rugby injury at 14 led him to chiropractic, how a 12 month trip turned into 24 years in Ireland, how he builds a family culture with his team, why he keeps chiropractic simple, what people learn from seeing their own INSiGHT nervous system scan, why care is a process and not one visit, and why protection of title matters for chiropractic in Ireland.",
    episodeNumber: 31,
    publishedAt: "2026-11-26T12:00:00Z",
  },
  {
    id: "ep-032",
    doctorName: "Dr. Hannah Emmett",
    doctorSlug: "hannah-emmett-mwyti4b2",
    clinicName: "Anttz Family Chiropractic",
    city: "Kingston upon Thames",
    state: "UK",
    videoUrl: "https://www.youtube.com/embed/JkeOMGKtjOI",
    thumbnail: "https://img.youtube.com/vi/JkeOMGKtjOI/hqdefault.jpg",
    quote: "Pain's not normal.",
    description:
      "Dr. Hannah Emmett leads Anttz Family Chiropractic in Kingston upon Thames, UK, and found chiropractic through a dance injury after failing her medicals for dance college. She shares how she almost walked away from chiropractic, the mentors who kept her in it, training at Life West in California, coming home to practice Network Spinal care as one of about 30 Network chiropractors in the UK, the simple elastic band analogy she uses to explain Network Spinal, why she sees herself as a facilitator, and what she wants every person with EDS or hypermobility to know.",
    episodeNumber: 32,
    publishedAt: "2026-11-27T12:00:00Z",
  },
  {
    id: "ep-033",
    doctorName: "Drs. Kirsten and Jared Spitz",
    doctorSlug: "dr-kirsten-spitz",
    alsoDoctorSlugs: ["dr-jared-spitz"],
    clinicName: "Apex Chiropractic",
    city: "Bothell",
    state: "WA",
    videoUrl: "https://www.youtube.com/embed/hae6UHDwOdQ",
    thumbnail: "https://img.youtube.com/vi/hae6UHDwOdQ/hqdefault.jpg",
    quote: "I don't want my kid to be fine. I want them to thrive.",
    description:
      "Drs. Kirsten and Jared Spitz run Apex Chiropractic in Bothell, Washington, a family practice built around kids, pregnancy and the whole family. They share how an injured powerlifter asked so many questions he ended up in chiropractic school, growing up in a family full of chiropractors, moving home to the Pacific Northwest, what military leadership taught Dr. Jared about connecting with patients, why moms often cry at the first visit, why they love seeing moms and babies in the first two weeks, why preconception care matters for mom and dad, and their mission to change the health of generations to come.",
    episodeNumber: 33,
    publishedAt: "2026-11-28T12:00:00Z",
  },
  {
    id: "ep-034",
    doctorName: "Dr. Vivek Soham",
    doctorSlug: "dr-vivek-soham",
    alsoDoctorSlugs: ["dr-vivek-soham-carlsbad"],
    clinicName: "Origin Modern Health & Wellness",
    city: "San Diego",
    state: "CA",
    videoUrl: "https://www.youtube.com/embed/-7jGjpryUxI",
    thumbnail: "https://img.youtube.com/vi/-7jGjpryUxI/hqdefault.jpg",
    quote: "Your body is smarter than I am.",
    description:
      "Dr. Vivek Soham leads Origin Modern Health & Wellness in Ocean Beach, San Diego, and picked chiropractic at nine years old. He shares the Ayurvedic and Vedic roots that made a less is more approach click, the mentor who taught him that your body is smarter than he is, what golf taught him about adjusting, why he renamed his practice Origin, why his office doesn't take patients they can't help, why selling with integrity lets you sleep at night, the decision to keep serving through a tough move and financial stress, and why pain isn't normal but health is.",
    episodeNumber: 34,
    publishedAt: "2026-11-29T12:00:00Z",
  },
  {
    id: "ep-035",
    doctorName: "Dr. Nicki Lykens",
    doctorSlug: "dr-nichole-lykens",
    clinicName: "Lykens Chiropractic",
    city: "Winchester",
    state: "VA",
    videoUrl: "https://www.youtube.com/embed/1mP8lrOiH40",
    thumbnail: "https://img.youtube.com/vi/1mP8lrOiH40/hqdefault.jpg",
    quote: "That's what we're on this planet for.",
    description:
      "Dr. Nicki Lykens grew up around chiropractic and now adjusts third and fourth generation practice members at Lykens Chiropractic in Winchester, Virginia. She shares the moment it all connected for her, why she teaches patients one thing at a time instead of overwhelming them, why she checks newborns and kids, how massage and classes fit into whole family wellness, and the fire that keeps her loving this work after more than two decades in practice.",
    episodeNumber: 35,
    publishedAt: "2026-11-30T12:00:00Z",
  },
  {
    id: "ep-036",
    doctorName: "Dr. Mike Rouskas",
    doctorSlug: "michael-rouskas",
    clinicName: "Rouskas Family Chiropractic",
    city: "Fairfield",
    state: "NJ",
    videoUrl: "https://www.youtube.com/embed/gcR4qADNsKo",
    thumbnail: "https://img.youtube.com/vi/gcR4qADNsKo/hqdefault.jpg",
    quote: "There's always hope out there.",
    description:
      "Dr. Mike Rouskas was told he would need surgery after a sports injury, so he went looking for other options, and that search led him to chiropractic. He shares why he believes there's always hope, why he thinks of the nervous system like a simple math equation, and what drives the way he serves families at Rouskas Family Chiropractic in Fairfield, New Jersey.",
    episodeNumber: 36,
    publishedAt: "2026-12-01T12:00:00Z",
  },
  {
    id: "ep-037",
    doctorName: "Dr. Jason Kramer",
    doctorSlug: "jason-kramer-mwefqqs9",
    clinicName: "Revolution Chiropractic",
    city: "Dallas",
    state: "TX",
    videoUrl: "https://www.youtube.com/embed/1xGIKVf1_i0",
    thumbnail: "https://img.youtube.com/vi/1xGIKVf1_i0/hqdefault.jpg",
    quote: "The chiropractor's job is to remove the interference and get out of the way.",
    description:
      "A car accident at 20 sent Dr. Jason Kramer to a chiropractor, who told him that if he really wanted to make a difference, he had to become one. The founder of Revolution Chiropractic in Dallas, Texas shares that turning point, the resilience that shaped his life and practice, what getting out of the way of the body means to him, why he measures the nervous system objectively instead of guessing, and why he asks every family about birth.",
    episodeNumber: 37,
    publishedAt: "2026-12-02T12:00:00Z",
  },
  {
    id: "ep-038",
    doctorName: "Dr. Serena Coffman",
    doctorSlug: "dr-serena-coffman",
    clinicName: "Vessel Chiropractic",
    city: "Boise",
    state: "ID",
    videoUrl: "https://www.youtube.com/embed/PO845t5EOnY",
    thumbnail: "https://img.youtube.com/vi/PO845t5EOnY/hqdefault.jpg",
    quote: "I was always kind of inclined to find a root cause.",
    description:
      "Dr. Serena Coffman of Vessel Chiropractic in Boise, Idaho talks about looking for the root cause, the meaning behind the name Vessel, how the brain takes in what you hear, see and taste, what nervous system traffic jams look like in kids, why parents are probably already doing their best and deserve more grace, and a story from her practice that stuck with both of them.",
    episodeNumber: 38,
    publishedAt: "2026-12-03T12:00:00Z",
  },
  {
    id: "ep-039",
    doctorName: "Dr. Rachel Babbitt & Dr. Annie Bishop",
    doctorSlug: "rise-wellness-chiropractic",
    clinicName: "Rise Wellness Chiropractic",
    city: "Grand Rapids",
    state: "MI",
    videoUrl: "https://www.youtube.com/embed/apOsH0Wp_KM",
    thumbnail: "https://img.youtube.com/vi/apOsH0Wp_KM/hqdefault.jpg",
    quote: "Taking care of you is taking care of your kids.",
    description:
      "Dr. Rachel Babbitt and Dr. Annie Bishop of Rise Wellness Chiropractic in Grand Rapids, Michigan talk about how a childhood chiropractor and a best friend's big sister led Dr. Annie to Life University, how being pregnant with twins pushed Dr. Rachel to build a resource network for expecting moms, why they started doing home visits, opening Rise when the twins were six months old, an office built for families, co-regulation between mom and baby, the gas pedal and brake pedal of the nervous system, and why one adjustment is like one workout.",
    episodeNumber: 39,
    publishedAt: "2026-12-04T12:00:00Z",
  },
  {
    id: "ep-040",
    doctorName: "Dr. Jacob Shively",
    doctorSlug: "dr-jacob-shively",
    clinicName: "Restoration Chiropractic",
    city: "Inman",
    state: "SC",
    videoUrl: "https://www.youtube.com/embed/7YNPA2Jo4qk",
    thumbnail: "https://img.youtube.com/vi/7YNPA2Jo4qk/hqdefault.jpg",
    quote: "Just trust the gut feeling.",
    description:
      "Dr. Jacob Shively of Restoration Chiropractic in Inman, South Carolina talks about growing up in a small town in Idaho, the hometown chiropractor his family went to, why he loves seeing families and kids, meeting people where they are, the moonwalking bear, insight scans, the nervous system as the foundation, function versus feeling, the messy middle, and trusting a parent's gut feeling.",
    episodeNumber: 40,
    publishedAt: "2026-12-05T12:00:00Z",
  },
];

/** Patient-facing episodes first. Falls back to the newest episodes. */
export function patientSpotlightEpisodes(limit = 3): SpotlightEpisode[] {
  const flagged = spotlightEpisodes.filter((episode) => episode.patientFacing);
  if (flagged.length >= limit) return flagged.slice(0, limit);
  const newest = [...spotlightEpisodes].reverse().filter((episode) => !episode.patientFacing);
  return [...flagged, ...newest].slice(0, limit);
}

export function getLatestEpisode(): SpotlightEpisode {
  return spotlightEpisodes[spotlightEpisodes.length - 1];
}

export function getEpisodeById(id: string): SpotlightEpisode | undefined {
  return spotlightEpisodes.find((ep) => ep.id === id);
}

/** "dr.-kara-zuleg", "dr-kara-zuleg", and "kara-zuleg" all become "kara-zuleg". */
export function normalizeDoctorSlug(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/^dr[.\-]+/, "")
    .replace(/\./g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getEpisodeByDoctorSlug(slug: string): SpotlightEpisode | undefined {
  const target = normalizeDoctorSlug(slug);
  if (!target) return undefined;
  return spotlightEpisodes.find(
    (ep) =>
      normalizeDoctorSlug(ep.doctorSlug) === target ||
      (ep.alsoDoctorSlugs ?? []).some((extra) => normalizeDoctorSlug(extra) === target),
  );
}
