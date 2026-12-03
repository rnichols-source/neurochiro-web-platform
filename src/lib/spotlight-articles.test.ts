import test from 'node:test'
import assert from 'node:assert/strict'
import { spotlightEpisodes } from '../app/(public)/spotlight/spotlight-data.ts'
import { ARTICLES } from './articles.ts'
import {
  episodeForArticle,
  getSpotlightArticle,
  spotlightArticleUrl,
  spotlightArticles,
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

test('every article points at a real Spotlight episode with a profile', () => {
  for (const article of spotlightArticles) {
    const episode = episodeForArticle(article)
    assert.ok(episode.doctorSlug, `${article.slug} has a doctor slug`)
    assert.match(youTubeId(episode.videoUrl), /^[A-Za-z0-9_-]{11}$/)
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
