import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cleanCopy, cleanLine, hasBlockedClaim, removeDashes, sayPatients } from './claims.ts'
import { discoverWebsite, searchQueries, type DiscoverInput } from './discover.ts'
import { emptyFacts, isGrounded, planFacts, type FactsContext, type SiteFacts } from './facts.ts'
import { planFlags, planIdentity, planPortalProfile } from './finalize.ts'
import { canonicalState, emailWebsiteCandidate, isPracticeSiteCandidate, splitTrailingZip, stripCredentials, surnameFromMiddleName, verifyPracticeSite } from './identity.ts'
import { imageSize, isBannerShape, isUsablePhotoSize, photoForPerson, rankBannerCandidates, readSiteImages, vetGalleryPhotos } from './images.ts'
import { emptyReport, noteFilled, reportLines } from './report.ts'
import { planCoOwners } from './team.ts'
import type { PageDocument } from './types.ts'

const DOSSIER = `PAGE home https://crossroads.example/
Crossroads Chiropractic in West Nashville. Husband and wife team Dr. Kent Replogle and Dr. Jocelyn Redlinski co-founded the practice.
We use INSiGHT neurological scans and gentle Torque Release Technique adjustments. Dr. Kent has been in practice for 8 years.
Dr. Kent earned his Doctor of Chiropractic at Life University and graduated in 2017. Dr. Jocelyn graduated from Palmer College of Chiropractic.
Our office has a kids play area, a nursing mother's room and an office dog named Scout. Free parking is behind the building next to the Corner Pub.
We welcome walk-ins on Mondays. The new patient special includes a complimentary consultation. We see families, kids and expecting moms and the nervous system is our focus.
The doctors speak English and Spanish. ${'the and our your '.repeat(10)}`

function ctx(overrides: Partial<FactsContext> = {}): FactsContext {
  return {
    dossier: DOSSIER,
    city: 'Nashville',
    state: 'TN',
    specialties: ['Torque Release Technique', 'Pediatric'],
    clinicName: 'Crossroads Chiropractic',
    country: 'US',
    now: new Date('2026-12-02T19:00:00Z'),
    ...overrides,
  }
}

function facts(overrides: Partial<SiteFacts> = {}): SiteFacts {
  return {
    ...emptyFacts(),
    schoolName: 'Life University',
    graduationYear: 2017,
    yearsInPractice: 8,
    postDoctoralTraining: ['Torque Release Technique', 'INSiGHT neurological scans'],
    education: [{ degree: 'Doctor of Chiropractic (DC)', school: 'Life University' }],
    languages: ['English', 'Spanish'],
    highlights: [
      'Husband and wife team Dr. Kent Replogle and Dr. Jocelyn Redlinski',
      'Gentle Torque Release Technique adjustments',
      'INSiGHT neurological scans for new patients',
      'A kids play area and a nursing mother\u2019s room',
    ],
    amenities: ['Kids play area', 'Nursing mother\'s room', 'Office dog Scout'],
    parkingInfo: 'Free parking is behind the building next to the Corner Pub.',
    acceptsWalkins: true,
    freeConsultation: true,
    ...overrides,
  }
}

describe('copy rules', () => {
  it('drops cure, guarantee and medication claims and AlignLife, keeps the rest', () => {
    const out = cleanCopy('Dr. Lee loves families. We cure back pain. Results are guaranteed. Stop taking your meds. AlignLife trained her. Patients feel welcome.')
    assert.equal(out.text, 'Dr. Lee loves families. Patients feel welcome.')
    assert.equal(out.droppedSentences, 4)
    assert.equal(hasBlockedClaim('Our adjustments heal diabetes.'), true)
    assert.equal(hasBlockedClaim('We accurately assess the secure spine.'), false)
  })

  it('says patients and removes em and en dashes', () => {
    assert.equal(sayPatients('Community members and a community member\'s story'), 'Patients and a patient\'s story')
    assert.equal(removeDashes('Monday\u2013Friday 8am\u20135pm \u2014 closed Sunday'), 'Monday-Friday 8am-5pm, closed Sunday')
    assert.equal(cleanCopy('Care for community members \u2014 gentle and specific.').text, 'Care for patients, gentle and specific.')
  })

  it('refuses a whole short item when any part is blocked', () => {
    assert.equal(cleanLine('Cures chronic pain', 80), '')
    assert.equal(cleanLine('Kids play area', 80), 'Kids play area')
  })
})

describe('identity tidy-up', () => {
  it('strips credentials from a last name and keeps real names', () => {
    assert.equal(stripCredentials('Replogle, D.C.'), 'Replogle')
    assert.equal(stripCredentials('Williamson DC'), 'Williamson')
    assert.equal(stripCredentials('Dr. Hoy'), 'Hoy')
    assert.equal(stripCredentials('Dc'), 'Dc')
    assert.equal(stripCredentials('O\'Dell'), 'O\'Dell')
  })

  it('uses the last word as the surname only when the practice calls the doctor that', () => {
    const site = 'Meet Dr. Noah Williamson, chiropractor.'
    assert.equal(surnameFromMiddleName('Noah', 'Daniel Williamson', site), 'Williamson')
    assert.equal(surnameFromMiddleName('Noah', 'Daniel Williamson', 'Meet Dr. Noah Daniel Williamson.'), null)
    assert.equal(surnameFromMiddleName('Noah', 'Williamson', site), null)
    assert.equal(surnameFromMiddleName('Ana', 'De La Cruz', 'Dr. Ana Cruz'), null)
  })

  it('splits a zip code off the street and spells states as codes', () => {
    assert.deepEqual(splitTrailingZip('8078 Highway 100 37221'), { street: '8078 Highway 100', zip: '37221' })
    assert.deepEqual(splitTrailingZip('1 Main St'), { street: '1 Main St', zip: '' })
    assert.deepEqual(splitTrailingZip('37221'), { street: '37221', zip: '' })
    assert.equal(canonicalState('TENNESSEE', 'US'), 'TN')
    assert.equal(canonicalState('TN', 'US'), null)
  })

  it('applies identity fixes without touching a good row', () => {
    const report = emptyReport()
    const patch = planIdentity({
      current: { first_name: 'Kent', last_name: 'Replogle, D.C.', address: '8078 Highway 100 37221', zip_code: '', state: 'TENNESSEE', country: 'US' },
      dossier: DOSSIER,
      firstBuild: true,
      report,
    })
    assert.deepEqual(patch, { last_name: 'Replogle', address: '8078 Highway 100', zip_code: '37221', state: 'TN' })
    const clean = planIdentity({
      current: { first_name: 'Kent', last_name: 'Replogle', address: '8078 Highway 100', zip_code: '37221', state: 'TN', country: 'US' },
      dossier: DOSSIER,
      firstBuild: false,
      report: emptyReport(),
    })
    assert.deepEqual(clean, {})
  })
})

describe('website discovery', () => {
  const input: DiscoverInput = { email: 'drkent@gmail.com', firstName: 'Kent', lastName: 'Replogle, D.C.', clinicName: 'Crossroads Chiropractic', city: 'Nashville', state: 'TN' }
  const good = '<html><body>Crossroads Chiropractic. Dr. Kent Replogle adjusts families in Nashville. Chiropractic for kids.</body></html>'

  it('uses a business email domain and never a free mail or own domain', () => {
    assert.equal(emailWebsiteCandidate('drkent@crossroads4health.com'), 'https://crossroads4health.com')
    assert.equal(emailWebsiteCandidate('drkent@gmail.com'), '')
    assert.equal(emailWebsiteCandidate('x@alignlife.com'), '')
    assert.equal(emailWebsiteCandidate('x@neurochirodirectory.com'), '')
  })

  it('filters directories, social sites and booking pages from search results', () => {
    assert.equal(isPracticeSiteCandidate('https://www.crossroads4health.com/'), true)
    assert.equal(isPracticeSiteCandidate('https://www.yelp.com/biz/crossroads'), false)
    assert.equal(isPracticeSiteCandidate('https://www.instagram.com/crossroads4health'), false)
    assert.equal(isPracticeSiteCandidate('https://crossroads.janeapp.com/'), false)
    assert.equal(isPracticeSiteCandidate('http://127.0.0.1/'), false)
  })

  it('accepts a site only when it names the doctor and fits the listing', () => {
    assert.equal(verifyPracticeSite({ text: good, firstName: 'Kent', lastName: 'Replogle', clinicName: '', city: 'Nashville' }).ok, true)
    assert.equal(verifyPracticeSite({ text: 'Dr. Replogle, plumber in Ohio.', firstName: 'Kent', lastName: 'Replogle', clinicName: '', city: 'Nashville' }).ok, false)
    assert.equal(verifyPracticeSite({ text: 'Chiropractic care by Dr. Smith in Nashville', firstName: 'Kent', lastName: 'Replogle', clinicName: '', city: 'Nashville' }).ok, false)
    assert.equal(verifyPracticeSite({ text: 'Chiropractic. Dr. Replogle sees patients in Dayton.', firstName: 'Kent', lastName: 'Replogle', clinicName: 'Crossroads', city: 'Nashville' }).ok, false)
  })

  it('finds the first verified site from search and skips wrong ones', async () => {
    const fetched: string[] = []
    const result = await discoverWebsite(input, {
      search: async () => ['https://www.yelp.com/biz/x', 'https://other.example/team', 'https://crossroads4health.com/about'],
      fetchHtml: async (url) => {
        fetched.push(url)
        return url.startsWith('https://crossroads4health.com') ? good : '<html>Chiropractic. Dr. Replogle in Dayton.</html>'
      },
    })
    assert.equal(result.found, true)
    if (result.found) {
      assert.equal(result.url, 'https://crossroads4health.com')
      assert.equal(result.source, 'web search')
    }
    assert.equal(fetched.includes('https://www.yelp.com'), false)
  })

  it('tries the email domain first and fails soft when search is down', async () => {
    const viaEmail = await discoverWebsite({ ...input, email: 'drkent@crossroads4health.com' }, {
      search: async () => { throw new Error('should not be needed') },
      fetchHtml: async () => good,
    })
    assert.equal(viaEmail.found && viaEmail.source, 'email domain')
    const down = await discoverWebsite(input, {
      search: async () => { throw new Error('search offline') },
      fetchHtml: async () => good,
    })
    assert.equal(down.found, false)
  })

  it('does not search for a listing with no usable name', async () => {
    let searched = false
    const result = await discoverWebsite({ ...input, lastName: '' }, {
      search: async () => { searched = true; return [] },
      fetchHtml: async () => null,
    })
    assert.equal(result.found, false)
    assert.equal(searched, false)
    assert.deepEqual(searchQueries(input), ['Crossroads Chiropractic Nashville TN chiropractor', 'Dr. Kent Replogle chiropractor Nashville TN'])
  })
})

describe('extra profile columns', () => {
  const blank = {
    chiropractic_school: null, graduation_year: null, years_in_practice: null, post_doctoral_training: [],
    education: [], languages: [], highlights: [], amenities: [], parking_info: null, accepts_walkins: false,
    free_consultation: false, seo_keywords: null,
  }

  it('fills every blank column from grounded facts', () => {
    const report = emptyReport()
    const patch = planFacts(blank, facts(), ctx(), report)
    assert.equal(patch.chiropractic_school, 'Life University')
    assert.equal(patch.graduation_year, 2017)
    assert.equal(patch.years_in_practice, 8)
    assert.deepEqual(patch.languages, ['English', 'Spanish'])
    assert.equal((patch.highlights as string[]).length, 4)
    assert.equal(patch.accepts_walkins, true)
    assert.equal(patch.free_consultation, true)
    assert.match(String(patch.seo_keywords), /Nashville chiropractor/)
    assert.deepEqual(report.skipped, [])
    assert.ok(report.filled.includes('highlights'))
  })

  it('never overwrites a doctor-entered value', () => {
    const report = emptyReport()
    const patch = planFacts({
      ...blank,
      chiropractic_school: 'Palmer College',
      highlights: ['Written by the doctor'],
      parking_info: 'Park in the lot',
      accepts_walkins: true,
      languages: ['French'],
    }, facts(), ctx(), report)
    for (const field of ['chiropractic_school', 'highlights', 'parking_info', 'accepts_walkins', 'languages']) {
      assert.equal(Object.hasOwn(patch, field), false, field)
    }
    assert.equal(patch.graduation_year, 2017)
  })

  it('skips facts the page text does not support', () => {
    const report = emptyReport()
    const patch = planFacts(blank, facts({
      schoolName: 'Harvard Medical School',
      graduationYear: 1999,
      yearsInPractice: 25,
      amenities: ['Hydrotherapy spa and sauna'],
      freeConsultation: false,
      highlights: ['Cures chronic pain', 'One', 'Two'],
    }), ctx(), report)
    assert.equal(Object.hasOwn(patch, 'chiropractic_school'), false)
    assert.equal(Object.hasOwn(patch, 'graduation_year'), false)
    assert.equal(Object.hasOwn(patch, 'years_in_practice'), false)
    assert.equal(Object.hasOwn(patch, 'amenities'), false)
    assert.equal(Object.hasOwn(patch, 'highlights'), false)
    assert.equal(Object.hasOwn(patch, 'free_consultation'), false)
    const fields = report.skipped.map((item) => item.field)
    assert.ok(fields.includes('chiropractic_school'))
    assert.ok(fields.includes('highlights'))
    assert.ok(report.skipped.every((item) => item.reason.length > 5))
  })

  it('keeps going when one column throws', () => {
    const report = emptyReport()
    const bad = facts({ amenities: null as unknown as string[] })
    const patch = planFacts(blank, bad, ctx(), report)
    assert.ok(report.skipped.some((item) => item.field === 'amenities' && /error/.test(item.reason)))
    assert.equal(patch.chiropractic_school, 'Life University')
  })

  it('writes patients and no cure claims in anything it generates', () => {
    const report = emptyReport()
    const patch = planFacts(blank, facts({ highlights: [
      'Community members get gentle adjustments, with scans',
      'Care for kids and expecting moms',
      'Torque Release Technique with the Integrator',
    ] }), ctx({ dossier: `${DOSSIER} Community members get gentle adjustments, with scans. Care for kids and expecting moms. Torque Release Technique with the Integrator.` }), report)
    const joined = JSON.stringify(patch)
    assert.equal(/community member/i.test(joined), false)
    assert.equal(/[\u2013\u2014]/.test(joined), false)
    assert.equal(/alignlife|\bcure/i.test(joined), false)
    assert.match(joined, /Patients get gentle adjustments/)
  })

  it('grounds a value by the share of its words found in the pages', () => {
    assert.equal(isGrounded('Life University', DOSSIER), true)
    assert.equal(isGrounded('Hydrotherapy spa and sauna', DOSSIER), false)
  })
})

describe('co-owners', () => {
  const pages: PageDocument[] = [{
    url: 'https://crossroads.example/team',
    kind: 'about',
    html: '<img src="/img/kent-replogle.jpg" alt="Dr. Kent Replogle"><img src="/img/jocelyn-redlinski-adjusting.jpg" alt="team"><img src="/img/logo.png" alt="logo">',
  }]
  const images = readSiteImages(pages)
  const team = [
    { name: 'Dr. Kent Replogle', credentials: 'DC', role: 'Co-founder and Chiropractor', relationship: 'owner' as const, bio: 'Dr. Kent Replogle co-founded Crossroads Chiropractic with Dr. Jocelyn Redlinski in West Nashville.' },
    { name: 'Dr. Jocelyn Redlinski', credentials: 'DC', role: 'Co-founder and Chiropractor', relationship: 'owner' as const, bio: 'Dr. Jocelyn Redlinski co-founded the practice with Dr. Kent Replogle. Her care cures everything.' },
    { name: 'Dr. Sam Associate', credentials: 'DC', role: 'Associate', relationship: 'associate' as const, bio: '' },
  ]
  const current = { last_name: 'Replogle', listing_format: 'lead', co_owners: [], clinic_name: 'Crossroads Chiropractic', photo_url: 'https://cdn.example/kent.jpg' }

  it('builds a practice listing when every owner has a photo matched by name', () => {
    const report = emptyReport()
    const patch = planCoOwners({ current, team, images, holderPhoto: 'https://cdn.example/kent.jpg', dossier: `${DOSSIER} Dr. Sam Associate`, report })
    assert.equal(patch.listing_format, 'practice')
    const owners = patch.co_owners as { name: string; photo_url: string; bio: string }[]
    assert.equal(owners.length, 2)
    assert.equal(owners[0].photo_url, 'https://cdn.example/kent.jpg')
    assert.match(owners[1].photo_url, /jocelyn-redlinski-adjusting\.jpg$/)
    assert.equal(/cures/i.test(owners[1].bio), false)
    assert.ok(report.needsPerson.some((line) => /associate/.test(line)))
  })

  it('leaves the listing alone and asks for a person when a photo cannot be matched', () => {
    const report = emptyReport()
    const patch = planCoOwners({ current, team, images: images.slice(0, 1), holderPhoto: '', dossier: DOSSIER, report })
    assert.deepEqual(patch, {})
    assert.ok(report.skipped.some((item) => item.field === 'co_owners' && /Jocelyn/.test(item.reason)))
    assert.ok(report.needsPerson.some((line) => /photos/.test(line)))
  })

  it('does nothing for a solo doctor, an existing practice listing or saved co-owners', () => {
    assert.deepEqual(planCoOwners({ current, team: [team[0]], images, holderPhoto: 'x', dossier: DOSSIER, report: emptyReport() }), {})
    assert.deepEqual(planCoOwners({ current: { ...current, listing_format: 'practice' }, team, images, holderPhoto: 'x', dossier: DOSSIER, report: emptyReport() }), {})
    assert.deepEqual(planCoOwners({ current: { ...current, co_owners: [{ name: 'Dr. Entered' }] }, team, images, holderPhoto: 'x', dossier: DOSSIER, report: emptyReport() }), {})
  })

  it('matches a photo only to its own doctor', () => {
    assert.match(photoForPerson(images, 'Dr. Jocelyn Redlinski', ['Dr. Kent Replogle']), /jocelyn/)
    assert.equal(photoForPerson(images, 'Dr. Nobody Else', []), '')
  })
})

describe('photos without alt text', () => {
  const html = `<div><h1>Meet Dr. Kent Replogle </h1><p>Kent grew up on a farm.</p><img src="https://cdn.example/a/CROSSROADSPROOF-13.jpg" alt=""></div>
    <div class="spacer">${'x'.repeat(2500)}</div>
    <div><h1>Meet Dr. Jocelyn Redlinski</h1><p>Jocelyn is from New York.</p><img src="https://cdn.example/b/CROSSROADSPROOF-14.jpg" alt=""></div>`
  const pages: PageDocument[] = [{ url: 'https://crossroads.example/meetourteam', html, kind: 'about' }]
  const images = readSiteImages(pages)

  it('uses the photo sitting next to the doctor heading when it is clearly the closest', () => {
    assert.match(photoForPerson(images, 'Dr. Kent Replogle', ['Dr. Jocelyn Redlinski'], pages), /CROSSROADSPROOF-13/)
    assert.match(photoForPerson(images, 'Dr. Jocelyn Redlinski', ['Dr. Kent Replogle'], pages), /CROSSROADSPROOF-14/)
  })

  it('gives up when the closest photo is not clearly closest', () => {
    const crowded: PageDocument[] = [{ url: 'https://x.example/team', kind: 'about', html: '<img src="https://cdn.example/1.jpg"><h1>Meet Dr. Kent Replogle</h1><img src="https://cdn.example/2.jpg">' }]
    assert.equal(photoForPerson(readSiteImages(crowded), 'Dr. Kent Replogle', [], crowded), '')
  })

  it('puts a photo of the practice first for the banner and leaves badges and logos out', () => {
    const list = readSiteImages([{ url: 'https://x.example/', kind: 'home', html: '<img src="https://c.example/badge.jpg" alt="Network member badge"><img src="https://c.example/team.jpg" alt="Meet the team"><img src="https://c.example/a.jpg" alt="Waiting area"><img src="https://c.example/front.jpg" alt="Exterior view of the practice">' }])
    const ranked = rankBannerCandidates(list, ['https://c.example/gallery.jpg'])
    assert.deepEqual(ranked.slice(0, 3), ['https://c.example/a.jpg', 'https://c.example/front.jpg', 'https://c.example/gallery.jpg'])
    assert.equal(rankBannerCandidates(list, []).some((url) => /badge|team/.test(url)), false)
  })
})

describe('banner images', () => {
  it('reads sizes from png, jpeg and gif headers', () => {
    const png = new Uint8Array(32)
    png.set([0x89, 0x50, 0x4e, 0x47], 0)
    new DataView(png.buffer).setUint32(16, 2400)
    new DataView(png.buffer).setUint32(20, 1200)
    assert.deepEqual(imageSize(png), { width: 2400, height: 1200 })
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x04, 0x38, 0x07, 0x80, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    assert.deepEqual(imageSize(jpeg), { width: 1920, height: 1080 })
    assert.equal(imageSize(new Uint8Array([1, 2, 3])), null)
  })

  it('accepts wide large photos and refuses portraits, squares and thumbnails', () => {
    assert.equal(isBannerShape({ width: 2400, height: 1200 }), true)
    assert.equal(isBannerShape({ width: 1200, height: 1200 }), false)
    assert.equal(isBannerShape({ width: 800, height: 400 }), false)
    assert.equal(isBannerShape({ width: 1000, height: 1500 }), false)
    assert.equal(isBannerShape(null), false)
  })
})

describe('finish flags and portal profile', () => {
  it('clears stale gap flags once the build has filled the gaps', () => {
    const flags = planFlags({
      clinic_name: 'Crossroads Chiropractic', bio: 'A real bio that is long enough to count.', photo_url: 'https://x/p.jpg',
      specialties: ['TRT'], hours: 'Monday: 10am-1pm', phone: '(615) 378-7813', address: '8078 Highway 100', city: 'Nashville',
      booking_url: '', latitude: 36.04, longitude: -86.95, lead_alert_phones: ['+19376387273'],
      needs_review: true, listing_exception: null, review_notes: null,
    })
    assert.equal(flags.needs_profile_finish, false)
    assert.deepEqual(flags.profile_missing, ['booking'])
    assert.equal(flags.needs_review, false)
  })

  it('keeps needs_review for the duplicate-name hold and for real gaps', () => {
    const base = {
      clinic_name: 'C', bio: 'A real bio that is long enough to count.', photo_url: 'https://x/p.jpg', specialties: ['TRT'],
      hours: 'Monday', phone: '1', address: '8078 Highway 100', city: 'Nashville', latitude: 36, longitude: -86, lead_alert_phones: [],
    }
    assert.equal(Object.hasOwn(planFlags({ ...base, needs_review: true, listing_exception: 'duplicate_name_city' }), 'needs_review'), false)
    const gap = planFlags({ ...base, photo_url: '', needs_review: true })
    assert.equal(gap.needs_profile_finish, true)
    assert.ok((gap.profile_missing as string[]).includes('photo'))
    assert.equal(Object.hasOwn(gap, 'needs_review'), false)
  })

  it('mirrors the listing into blank portal profile columns only', () => {
    const next = planPortalProfile(
      { avatar_url: null, practice_name: 'Typed by the doctor', website: '', years_in_practice: null },
      { photo_url: 'https://x/p.jpg', clinic_name: 'Crossroads', city: 'Nashville', state: 'TN', website_url: 'https://crossroads.example', chiropractic_school: 'Life University', years_in_practice: 8 },
    )
    assert.equal(next.avatar_url, 'https://x/p.jpg')
    assert.equal(Object.hasOwn(next, 'practice_name'), false)
    assert.equal(next.website, 'https://crossroads.example')
    assert.equal(next.years_in_practice, 8)
  })
})

describe('run report', () => {
  it('writes what was filled, skipped and left for a person, with no dashes', () => {
    const report = emptyReport()
    report.website = { url: 'https://crossroads4health.com', source: 'web search' }
    noteFilled(report, 'banner_url', 'highlights', 'highlights')
    report.skipped.push({ field: 'free_consultation', reason: 'the pages do not offer a free consultation' })
    report.needsPerson.push('office hours')
    const lines = reportLines(report)
    assert.equal(lines[0], 'Website found by web search: https://crossroads4health.com.')
    assert.equal(lines[1], 'Profile filled: banner, highlights.')
    assert.equal(lines[2], 'Profile skipped: free consultation (the pages do not offer a free consultation).')
    assert.equal(lines[3], 'Needs a person: office hours.')
    assert.equal(lines.some((line) => /[\u2013\u2014]/.test(line)), false)
  })
})

describe('a Stripe-created listing end to end (no model, no network)', () => {
  it('turns the thin payment-time row into a built-out listing and clears its flags', () => {
    const report = emptyReport()
    const row: Record<string, unknown> = {
      first_name: 'Kent', last_name: 'Replogle, D.C.', email: 'drkent@crossroads4health.com', clinic_name: 'Crossroads Chiropractic',
      address: '8078 Highway 100 37221', city: 'Nashville', state: 'TENNESSEE', country: 'US', zip_code: null,
      listing_format: 'lead', co_owners: [], highlights: null, education: null, languages: null, amenities: [],
      post_doctoral_training: null, chiropractic_school: null, years_in_practice: null, graduation_year: null,
      photo_url: 'https://cdn.example/kent.jpg', bio: 'A real bio that is long enough to count.', specialties: ['TRT'],
      hours: 'Monday: 10am-1pm', phone: '(615) 378-7813', booking_url: 'https://crossroads.example/book', latitude: 36.04, longitude: -86.95,
      needs_profile_finish: true, profile_missing: ['clinic', 'photo', 'hours', 'booking'], needs_review: true, listing_exception: null, review_notes: null,
      lead_alert_phones: ['+19376387273'], accepts_walkins: false, free_consultation: false,
    }
    const pages: PageDocument[] = [{
      url: 'https://crossroads.example/team', kind: 'about',
      html: '<img src="/kent-replogle.jpg" alt="Dr. Kent Replogle"><img src="/jocelyn-redlinski.jpg" alt="Dr. Jocelyn Redlinski">',
    }]
    const siteFacts = facts({
      team: [
        { name: 'Dr. Kent Replogle', credentials: 'DC', role: 'Co-founder and Chiropractor', relationship: 'owner', bio: 'Dr. Kent Replogle co-founded Crossroads Chiropractic in West Nashville.' },
        { name: 'Dr. Jocelyn Redlinski', credentials: 'DC', role: 'Co-founder and Chiropractor', relationship: 'owner', bio: 'Dr. Jocelyn Redlinski co-founded Crossroads Chiropractic with Dr. Kent Replogle.' },
      ],
    })
    const patch: Record<string, unknown> = {}
    Object.assign(patch, planIdentity({ current: row, dossier: DOSSIER, firstBuild: true, report }))
    Object.assign(patch, planFacts(row, siteFacts, ctx({ state: String(patch.state) }), report))
    Object.assign(patch, planCoOwners({ current: { ...row, ...patch }, team: siteFacts.team, images: readSiteImages(pages), holderPhoto: String(row.photo_url), dossier: DOSSIER, report }))
    const merged = { ...row, ...patch }
    Object.assign(merged, planFlags(merged))

    assert.equal(merged.last_name, 'Replogle')
    assert.equal(merged.state, 'TN')
    assert.equal(merged.address, '8078 Highway 100')
    assert.equal(merged.zip_code, '37221')
    assert.equal(merged.listing_format, 'practice')
    assert.equal((merged.co_owners as unknown[]).length, 2)
    assert.equal(merged.chiropractic_school, 'Life University')
    assert.equal(merged.needs_profile_finish, false)
    assert.deepEqual(merged.profile_missing, [])
    assert.equal(merged.needs_review, false)
    // Doctor and checkout values that were already good are untouched.
    assert.equal(merged.phone, '(615) 378-7813')
    assert.equal(merged.bio, row.bio)
    assert.equal(merged.photo_url, row.photo_url)
    assert.equal(reportLines(report).some((line) => /[\u2013\u2014]/.test(line)), false)
  })
})

describe('site builder photos and two line addresses', () => {
  const WIX_THUMB = 'https://static.wixstatic.com/media/abc123_def~mv2.jpeg/v1/fill/w_123,h_82,al_c,q_80,usm_0.66_1.00_0.01,blur_2,enc_avif,quality_auto/abc123_def~mv2.jpeg'

  it('swaps a Wix blurred placeholder for a sharp web sized copy and leaves other hosts alone', async () => {
    const { fullSizeImageUrl } = await import('./urls.ts')
    assert.equal(fullSizeImageUrl(WIX_THUMB), 'https://static.wixstatic.com/media/abc123_def~mv2.jpeg/v1/fit/w_1600,h_1600,q_85/abc123_def~mv2.jpeg')
    assert.equal(fullSizeImageUrl('https://static.wixstatic.com/media/plain.jpg'), 'https://static.wixstatic.com/media/plain.jpg')
    assert.equal(fullSizeImageUrl('https://example.com/a.jpg'), 'https://example.com/a.jpg')
  })

  it('reads the site images, headshot and gallery at the sharp size', async () => {
    const { extractProfile } = await import('./extract.ts')
    const html = `<html><head><title>Tree</title></head><body><h1>Meet Dr. Elessa</h1><img src="${WIX_THUMB}" alt="Dr. Elessa Jacobs"><footer>1111 WO Ezell Blvd<br>Spartanburg, SC 29301</footer></body></html>`
    const pages = [{ url: 'https://tree.example/', html, kind: 'home' }] as PageDocument[]
    assert.match(readSiteImages(pages)[0].src, /\/v1\/fit\/w_1600,h_1600,q_85\//)
    const extracted = extractProfile(pages)
    assert.match(extracted.galleryUrls[0], /\/v1\/fit\/w_1600,h_1600,q_85\//)
    assert.doesNotMatch(extracted.galleryUrls.join(' ') + extracted.headshotUrl, /blur_2/)
  })

  it('finds a street address that sits on its own line above the city', async () => {
    const { extractProfile } = await import('./extract.ts')
    const html = '<html><body><h1>Tree of Life</h1><p>1111 WO Ezell Blvd</p><p>Spartanburg, SC 29301</p></body></html>'
    const extracted = extractProfile([{ url: 'https://tree.example/', html, kind: 'home' }] as PageDocument[])
    assert.equal(extracted.address, '1111 WO Ezell Blvd')
    assert.equal(extracted.city, 'Spartanburg')
    assert.equal(extracted.state, 'SC')
    assert.equal(extracted.zipCode, '29301')
  })
})

describe('icons, tiny pictures and messy hours from site builders', () => {
  function png(width: number, height: number): Uint8Array {
    const bytes = new Uint8Array(64)
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const view = new DataView(bytes.buffer)
    view.setUint32(16, width)
    view.setUint32(20, height)
    return bytes
  }

  it('does not treat a 200 px social icon as a photo, and keeps real pictures and unknown sizes', () => {
    assert.equal(isUsablePhotoSize({ width: 200, height: 200 }), false)
    assert.equal(isUsablePhotoSize({ width: 1600, height: 900 }), true)
    assert.equal(isUsablePhotoSize({ width: 800, height: 1200 }), true)
    assert.equal(isUsablePhotoSize({ width: 1600, height: 200 }), false)
    assert.equal(isUsablePhotoSize(null), true)
  })

  it('vets gallery candidates by size and keeps what it cannot measure', async () => {
    const sizes: Record<string, Uint8Array | null> = {
      'https://x.example/icon.png': png(200, 200),
      'https://x.example/photo.jpg': png(1600, 1067),
      'https://x.example/huge.jpg': null,
    }
    const kept = await vetGalleryPhotos(Object.keys(sizes), async (url) => (sizes[url] ? { bytes: sizes[url] as Uint8Array } : null))
    assert.deepEqual(kept, ['https://x.example/photo.jpg', 'https://x.example/huge.jpg'])
    const failing = await vetGalleryPhotos(['https://x.example/a.jpg'], async () => { throw new Error('network') })
    assert.deepEqual(failing, ['https://x.example/a.jpg'])
  })

  it('drops hyphen filler and repeated weekdays from hours text', async () => {
    const { tidyHoursLines, extractProfile } = await import('./extract.ts')
    assert.deepEqual(tidyHoursLines([
      'Monday 8:00a - 11:00a 3:00p - 7:00p',
      'Tuesday -------------- 3:00p - 7:00p',
      'Wednesday 8:00a - 11:00a --------------',
      'Tuesday ------------ 3:00p - 7:00p',
      'Wednesday 8:00a - 11:00a ------------',
    ]), ['Monday 8:00a - 11:00a 3:00p - 7:00p', 'Tuesday 3:00p - 7:00p', 'Wednesday 8:00a - 11:00a'])
    const html = '<html><body><p>Monday 8:00a - 11:00a</p><p>Tuesday ------ 3:00p - 7:00p</p></body></html>'
    const extracted = extractProfile([{ url: 'https://x.example/', html, kind: 'home' }] as PageDocument[])
    assert.doesNotMatch(extracted.hours, /--/)
  })
})
