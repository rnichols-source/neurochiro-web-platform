import test from 'node:test'
import assert from 'node:assert/strict'
import { spotlightEpisodes } from '../app/(public)/spotlight/spotlight-data.ts'
import { ARTICLES } from './articles.ts'
import {
  episodeForArticle,
  getSpotlightArticle,
  spotlightArticleUrl,
  spotlightArticles,
  subjectForArticle,
  youTubeId,
} from './spotlight-articles.ts'

const NEW_LEARN_SLUG = 'first-visit-nervous-system-chiropractor'

function allCopy(): string[] {
  const out: string[] = []
  for (const a of spotlightArticles) {
    out.push(a.title, a.description, ...a.intro, ...a.covers, ...a.about)
    for (const t of a.takeaways) out.push(t.heading, t.quote)
  }
  const learn = ARTICLES.find((a) => a.slug === NEW_LEARN_SLUG)
  assert.ok(learn, 'new learn article exists')
  out.push(learn.title, learn.intro, ...learn.takeaways)
  for (const s of learn.sections) out.push(s.heading, s.body)
  for (const l of learn.links ?? []) out.push(l.label)
  return out
}

test('every article has a doctor profile, and a video only when the episode is published', () => {
  let unpublished = 0
  for (const article of spotlightArticles) {
    const subject = subjectForArticle(article)
    assert.ok(subject.doctorSlug, `${article.slug} has a doctor slug`)
    assert.equal(getSpotlightArticle(article.slug), article)
    assert.equal(spotlightArticleUrl(article.slug), `https://www.neurochiro.co/spotlight/${article.slug}`)
    if (article.episodeId) {
      const episode = episodeForArticle(article)
      if (episode && !article.videoUrl) {
        assert.equal(episode.doctorSlug, subject.doctorSlug)
        assert.match(youTubeId(episode.videoUrl), /^[A-Za-z0-9_-]{11}$/)
        assert.equal(subject.videoUrl, episode.videoUrl)
        assert.equal(subject.publishedAt, episode.publishedAt)
        assert.equal(subject.episodeNumber, episode.episodeNumber)
      } else {
        assert.ok(article.videoUrl)
        assert.ok(article.publishedAt)
        assert.ok(article.episodeNumber)
        assert.equal(subject.videoUrl, article.videoUrl)
        assert.equal(subject.publishedAt, article.publishedAt)
        assert.equal(subject.episodeNumber, article.episodeNumber)
        assert.match(youTubeId(article.videoUrl), /^[A-Za-z0-9_-]{11}$/)
        if (episode) assert.equal(episode.doctorSlug, subject.doctorSlug)
      }
    } else {
      unpublished += 1
      assert.equal(episodeForArticle(article), undefined)
      assert.equal(subject.videoUrl, null)
      assert.equal(subject.publishedAt, null)
      assert.equal(subject.episodeNumber, null)
      assert.equal(subject.duration, null)
      assert.ok(article.guest)
      assert.equal(article.guest.doctorSlug, subject.doctorSlug)
    }
  }
  assert.equal(unpublished, 0)
  assert.ok(spotlightEpisodes.length >= spotlightArticles.length - unpublished)
})

test('the DeBoer article is Spotlight episode 30 with the published video', () => {
  const article = getSpotlightArticle('ashley-deboer-scottsdale-az')
  assert.ok(article)
  assert.equal(article.episodeId, 'ep-030')
  assert.equal(article.episodeNumber, 30)
  assert.equal(article.videoUrl, 'https://www.youtube.com/embed/LkkuZIRR3bo')
  assert.equal(article.publishedAt, '2026-12-04T16:17:44Z')
  assert.equal(article.duration, 'PT25M5S')
  assert.equal(article.citySlug, 'scottsdale-az')
  assert.equal(article.cityLabel, 'Scottsdale, AZ')
  assert.equal(article.guest?.clinicName, 'reluume')
  assert.equal(article.guest?.doctorName, 'Dr. Ashley DeBoer')
  assert.equal(article.guest?.doctorSlug, 'dr-ashley-deboer')
  const subject = subjectForArticle(article)
  assert.equal(subject.episodeNumber, 30)
  assert.equal(subject.videoUrl, 'https://www.youtube.com/embed/LkkuZIRR3bo')
  assert.equal(youTubeId(subject.videoUrl || ''), 'LkkuZIRR3bo')
  assert.equal(subject.publishedAt, '2026-12-04T16:17:44Z')
  assert.equal(subject.duration, 'PT25M5S')
  assert.equal(subject.image, 'https://img.youtube.com/vi/LkkuZIRR3bo/hqdefault.jpg')
  assert.equal(subject.doctorName, 'Dr. Ashley DeBoer')
  assert.equal(subject.clinicName, 'reluume')
  assert.equal(subject.city, 'Scottsdale')
  assert.equal(subject.state, 'AZ')
})

test('slugs and episodes are unique', () => {
  assert.equal(new Set(spotlightArticles.map((a) => a.slug)).size, spotlightArticles.length)
  const episodeIds = spotlightArticles.flatMap((a) => (a.episodeId ? [a.episodeId] : []))
  assert.equal(new Set(episodeIds).size, episodeIds.length)
  assert.equal(new Set(ARTICLES.map((a) => a.slug)).size, ARTICLES.length)
})

test('city slugs look like city pages', () => {
  for (const article of spotlightArticles) {
    assert.match(article.citySlug, /^[a-z0-9-]+-[a-z]{2}$/)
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
