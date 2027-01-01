import test from 'node:test'
import assert from 'node:assert/strict'
import { spotlightEpisodes } from '../app/(public)/spotlight/spotlight-data.ts'
import { ARTICLES } from './articles.ts'
import {
  SPOTLIGHT_ARTICLE_DATE,
  episodeForArticle,
  getSpotlightArticle,
  spotlightArticleDate,
  spotlightArticleUrl,
  spotlightArticles,
  spotlightFindPath,
  subjectForArticle,
  youTubeId,
} from './spotlight-articles.ts'

const NEW_LEARN_SLUG = 'first-visit-nervous-system-chiropractor'

function allCopy(): string[] {
  const out: string[] = []
  for (const a of spotlightArticles) {
    out.push(a.title, a.description, a.cityLabel, ...a.intro, ...a.covers, ...a.about)
    if (a.profileLabel) out.push(a.profileLabel)
    for (const profile of a.alsoProfiles ?? []) out.push(profile.name, profile.label)
    for (const t of a.takeaways) out.push(t.heading, t.quote)
  }
  const learn = ARTICLES.find((a) => a.slug === NEW_LEARN_SLUG)
  assert.ok(learn, 'new learn article exists')
  out.push(learn.title, learn.intro, ...learn.takeaways)
  for (const s of learn.sections) out.push(s.heading, s.body)
  for (const l of learn.links ?? []) out.push(l.label)
  return out
}

test('every article points at a real Spotlight episode with a profile', () => {
  for (const article of spotlightArticles) {
    const episode = episodeForArticle(article)
    const subject = subjectForArticle(article)
    if (!episode) {
      assert.ok(article.guest, `${article.slug} needs a guest when the video is unpublished`)
      assert.ok(subject.doctorSlug, `${article.slug} has a doctor slug`)
      assert.ok(subject.doctorName, `${article.slug} has a doctor name`)
      if (article.videoUrl) {
        assert.equal(subject.videoUrl, article.videoUrl)
        assert.match(youTubeId(article.videoUrl), /^[A-Za-z0-9_-]{11}$/)
        assert.ok(subject.publishedAt)
      }
      assert.equal(getSpotlightArticle(article.slug), article)
      assert.equal(spotlightArticleUrl(article.slug), `https://www.neurochiro.co/spotlight/${article.slug}`)
      continue
    }
    assert.ok(episode.doctorSlug, `${article.slug} has a doctor slug`)
    assert.match(youTubeId(episode.videoUrl), /^[A-Za-z0-9_-]{11}$/)
    assert.equal(subject.videoUrl, episode.videoUrl)
    assert.ok(subject.publishedAt)
    assert.equal(getSpotlightArticle(article.slug), article)
    assert.equal(spotlightArticleUrl(article.slug), `https://www.neurochiro.co/spotlight/${article.slug}`)
  }
  assert.ok(spotlightEpisodes.length >= spotlightArticles.length)
})

test('slugs and episodes are unique', () => {
  assert.equal(new Set(spotlightArticles.map((a) => a.slug)).size, spotlightArticles.length)
  assert.equal(new Set(spotlightArticles.map((a) => a.episodeId)).size, spotlightArticles.length)
  assert.equal(new Set(ARTICLES.map((a) => a.slug)).size, ARTICLES.length)
})

test('find-a-doctor links stay on site routes', () => {
  for (const article of spotlightArticles) {
    const path = spotlightFindPath(article)
    assert.match(path, /^\/[a-z0-9/-]+$/, `${article.slug} find path ${path}`)
    assert.equal(path.includes('://'), false)
    if (article.citySlug) {
      assert.equal(article.ctaPath, undefined, `${article.slug} uses a city page`)
      assert.match(article.citySlug, /^[a-z0-9-]+-[a-z]{2}$/)
      assert.equal(path, `/chiropractor/${article.citySlug}`)
    } else {
      assert.ok(article.ctaPath, `${article.slug} needs a find-a-doctor path`)
      assert.equal(path, article.ctaPath)
    }
  }
  assert.equal(spotlightFindPath(getSpotlightArticle('benjamin-martin-ballincollig')!), '/directory/locations/eu')
  assert.equal(spotlightFindPath(getSpotlightArticle('hannah-emmett-kingston')!), '/directory/locations/uk')
  assert.equal(spotlightFindPath(getSpotlightArticle('kirsten-jared-spitz-bothell')!), '/chiropractor/bothell-wa')
  assert.equal(spotlightFindPath(getSpotlightArticle('vivek-soham-san-diego')!), '/chiropractor/san-diego-ca')
  assert.equal(spotlightFindPath(getSpotlightArticle('rachel-babbitt-annie-bishop-grand-rapids-mi')!), '/chiropractor/grand-rapids-mi')
})

test('article dates stay put unless an article sets its own day', () => {
  for (const article of spotlightArticles) {
    const date = spotlightArticleDate(article)
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
    if (!article.date) assert.equal(date, SPOTLIGHT_ARTICLE_DATE)
  }
  for (const slug of [
    'benjamin-martin-ballincollig',
    'hannah-emmett-kingston',
    'kirsten-jared-spitz-bothell',
    'vivek-soham-san-diego',
  ]) {
    assert.equal(spotlightArticleDate(getSpotlightArticle(slug)!), '2026-12-18')
  }
  assert.equal(spotlightArticleDate(getSpotlightArticle('rachel-babbitt-annie-bishop-grand-rapids-mi')!), '2027-01-01')
})

test('Rise Wellness uses the live interview video even without an episode row', () => {
  const article = getSpotlightArticle('rachel-babbitt-annie-bishop-grand-rapids-mi')
  assert.ok(article)
  assert.equal(article.episodeId, 'ep-039')
  assert.equal(article.videoUrl, 'https://www.youtube.com/embed/apOsH0Wp_KM')
  const subject = subjectForArticle(article)
  assert.equal(subject.videoUrl, article.videoUrl)
  assert.equal(subject.publishedAt, article.publishedAt)
  assert.equal(subject.episodeNumber, 39)
  assert.equal(subject.doctorSlug, 'rise-wellness-chiropractic')
  assert.equal(subject.videoUrl?.includes('not published'), false)
})

test('DeBoer, Lykens, Rouskas, and Kramer use the published episode videos', () => {
  const expected: Record<string, string> = {
    'ashley-deboer-scottsdale-az': 'https://www.youtube.com/embed/LkkuZIRR3bo',
    'nichole-lykens-winchester-va': 'https://www.youtube.com/embed/1mP8lrOiH40',
    'michael-rouskas-fairfield-nj': 'https://www.youtube.com/embed/gcR4qADNsKo',
    'jason-kramer-dallas-tx': 'https://www.youtube.com/embed/1xGIKVf1_i0',
  }
  for (const [slug, videoUrl] of Object.entries(expected)) {
    const article = getSpotlightArticle(slug)
    assert.ok(article, slug)
    const subject = subjectForArticle(article)
    assert.equal(subject.videoUrl, videoUrl, slug)
    assert.ok(subject.publishedAt, slug)
    assert.equal(subject.videoUrl?.includes('not published'), false)
  }
})

test('takeaway quotes are short and not repeated', () => {
  const seen = new Set<string>()
  for (const article of spotlightArticles) {
    assert.ok(article.takeaways.length >= 4, `${article.slug} has takeaways`)
    for (const t of article.takeaways) {
      assert.ok(t.quote.split(/\s+/).length <= 20, `quote too long: ${t.quote}`)
      assert.ok(!seen.has(t.quote), `repeated quote: ${t.quote}`)
      seen.add(t.quote)
    }
  }
})

test('titles and descriptions fit search results', () => {
  for (const article of spotlightArticles) {
    assert.ok(article.title.length <= 62, `${article.slug} title is ${article.title.length} characters`)
    assert.ok(article.description.length <= 170, `${article.slug} description is ${article.description.length} characters`)
  }
})

test('copy follows the house rules', () => {
  const banned: [RegExp, string][] = [
    [/[\u2013\u2014]/, 'em or en dash'],
    [/\bcure[sd]?\b/i, 'cure claim'],
    [/\bheal(s|ed|ing)?\b/i, 'heal claim'],
    [/drop (your )?meds/i, 'drop meds'],
    [/perfect storm/i, 'perfect storm'],
    [/align\s?life/i, 'AlignLife branding'],
    [/neurochirodirectory/i, 'old domain'],
    [/\bclients?\b/i, 'say patients'],
    [/\bguarantee/i, 'guarantee'],
  ]
  for (const text of allCopy()) {
    for (const [pattern, label] of banned) {
      assert.ok(!pattern.test(text), `${label} in: ${text}`)
    }
  }
})

test('new learn article links to the directory and city pages', () => {
  const learn = ARTICLES.find((a) => a.slug === NEW_LEARN_SLUG)
  assert.ok(learn)
  const hrefs = (learn.links ?? []).map((l) => l.href)
  assert.ok(hrefs.includes('/directory'))
  assert.ok(hrefs.filter((h) => h.startsWith('/chiropractor/')).length >= 3)
})
