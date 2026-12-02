/**
 * Picks the practice name from everything a home page says about itself.
 *
 * The old pick took og:site_name first. On Wix that is the squashed site name ("LiveWellChiro") while the
 * page title and the schema.org LocalBusiness carry the real one ("Live Well Family Chiropractic"). Other
 * sites put a search phrase in the title ("Palm Coast Chiropractor | Inner Balance Chiropractic").
 * Every candidate is scored, and the best one wins. When nothing scores well the name is left blank so the
 * application's name (already on the listing) stays.
 */

export type NameSources = {
  /** Names from JSON-LD nodes, with the node's @type. */
  jsonLd: { types: string[]; name: string }[]
  siteName: string
  ogTitle: string
  title: string
}

type Candidate = { name: string; weight: number; source: string }

const BUSINESS_TYPES = /^(localbusiness|medicalbusiness|medicalclinic|chiropractor|physician|healthandbeautybusiness|healthclub|dentist|pediatric|hospital|medicalorganization)$/i
const PRACTICE_WORDS = /\b(chiropractic|wellness|health|clinic|center|centre|spine|collective|neurology|family|healing|studio|care|neuro|nervous)\b/i
const SEPARATORS = /\s+[|\u2013\u2014\u00b7\u2022]\s+|\s+-\s+|:\s+|\s*\|\s*/

function squash(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

export function splitNameSegments(value: string): string[] {
  return value.replace(/\s+/g, ' ').trim().split(SEPARATORS).map((part) => part.trim()).filter(Boolean)
}

/** "LiveWellChiro" and "handsonhealthchirop": one long word with no spaces, camel case or all lowercase. */
export function looksSquashed(name: string): boolean {
  if (/\s/.test(name)) return false
  if (/[a-z][A-Z]/.test(name)) return true
  return name.length >= 12 && /^[a-z0-9]+$/.test(name)
}

/** Search phrases, bare place names and keyword titles are not practice names. */
function badness(name: string): number {
  let penalty = 0
  if (looksSquashed(name)) penalty += 6
  if (/\bchiropractors?\b/i.test(name)) penalty += 8
  if (/\s[A-Z]{2}$/.test(name)) penalty += 3
  if (/\b[A-Z]{2}\s+\d{5}\b/.test(name)) penalty += 5
  if (/^[A-Za-z .'-]{2,30},?\s+[A-Z]{2}$/.test(name) && !PRACTICE_WORDS.test(name)) penalty += 5
  if (/\b(near me|best|top rated|in my area)\b/i.test(name)) penalty += 4
  if (name.length > 60) penalty += 4
  if (/^(one moment|just a moment|attention required|access denied|forbidden|not found|404|403|please wait|checking your browser|are you a robot|verify you are human)/i.test(name)) penalty += 12
  if (/^(home|welcome|about|about us|contact|contact us|services|chiropractic|chiropractic care|chiropractic (center|centre|clinic)|wellness( (center|centre|clinic))?|health|clinic)$/i.test(name)) penalty += 8
  return penalty
}

function candidatesFrom(sources: NameSources): Candidate[] {
  const list: Candidate[] = []
  const add = (value: string, weight: number, source: string, split = true) => {
    const clean = value.replace(/\s+/g, ' ').trim()
    if (!clean) return
    for (const part of split ? splitNameSegments(clean) : [clean]) list.push({ name: part, weight, source })
  }
  for (const node of sources.jsonLd) {
    const business = node.types.some((type) => BUSINESS_TYPES.test(type))
    const organization = node.types.some((type) => /^organization$/i.test(type))
    const website = node.types.some((type) => /^website$/i.test(type))
    add(node.name, business ? 6 : organization ? 5 : website ? 3 : 0, 'schema')
  }
  add(sources.siteName, 4, 'site_name')
  add(sources.title, 4, 'title')
  add(sources.ogTitle, 2, 'og_title')
  return list.filter((item) => item.weight > 0)
}

/** The best practice name, or '' when no candidate looks like one. */
export function chooseClinicName(sources: NameSources): string {
  const candidates = candidatesFrom(sources)
  if (!candidates.length) return ''
  const groups = new Map<string, { name: string; score: number; sources: Set<string> }>()
  // One source never counts twice: a group scores its best source, plus a small bonus for each other kind of source (schema, site name, title) that agrees.
  for (const item of candidates) {
    const key = squash(item.name)
    if (!key) continue
    const found = groups.get(key)
    if (found) {
      found.score = Math.max(found.score, item.weight)
      found.sources.add(item.source)
    } else {
      groups.set(key, { name: item.name, score: item.weight, sources: new Set([item.source]) })
    }
  }
  const all = [...groups.entries()]
  const scored = all.map(([key, group]) => {
    let score = group.score + Math.min(3, group.sources.size - 1) - badness(group.name)
    if (PRACTICE_WORDS.test(group.name)) score += 2
    if (/\s/.test(group.name)) score += 1
    // The fuller name wins over the one it extends: "Hands On Health Chiropractic" over "Hands on Health".
    for (const [otherKey] of all) if (otherKey !== key && key.startsWith(otherKey) && otherKey.length >= 6) score += 1
    return { name: group.name, score }
  })
  scored.sort((a, b) => b.score - a.score || b.name.length - a.name.length)
  const best = scored[0]
  return best && best.score >= 4 ? best.name.slice(0, 160) : ''
}
