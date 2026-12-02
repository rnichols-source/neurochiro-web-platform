import { emailWebsiteCandidate, isPracticeSiteCandidate, stripCredentials, verifyPracticeSite } from './identity.ts'
import { visibleText } from './extract.ts'

export type DiscoverInput = {
  email: string
  firstName: string
  lastName: string
  clinicName: string
  city: string
  state: string
}

export type DiscoverDeps = {
  /** Returns candidate page URLs for a plain-text query. May throw. */
  search: (query: string) => Promise<string[]>
  fetchHtml: (url: string) => Promise<string | null>
}

export type DiscoverResult =
  | { found: true; url: string; source: 'email domain' | 'web search'; reason: string }
  | { found: false; reason: string }

export function searchQueries(input: DiscoverInput): string[] {
  const surname = stripCredentials(input.lastName)
  const place = [input.city, input.state].filter(Boolean).join(' ').trim()
  const who = `Dr. ${[input.firstName, surname].filter(Boolean).join(' ')}`.trim()
  const queries: string[] = []
  if (input.clinicName.trim()) queries.push(`${input.clinicName.trim()} ${place} chiropractor`.trim())
  queries.push(`${who} chiropractor ${place}`.trim())
  return [...new Set(queries)].slice(0, 2)
}

function origin(url: string): string {
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

export async function discoverWebsite(input: DiscoverInput, deps: DiscoverDeps): Promise<DiscoverResult> {
  if (stripCredentials(input.lastName).length < 3) return { found: false, reason: 'No usable last name to search with.' }
  const tried = new Set<string>()
  const notes: string[] = []

  async function check(candidate: string, source: 'email domain' | 'web search'): Promise<DiscoverResult | null> {
    const site = origin(candidate)
    if (!site || tried.has(site) || !isPracticeSiteCandidate(site)) return null
    tried.add(site)
    let html: string | null = null
    try {
      html = await deps.fetchHtml(site)
    } catch {
      html = null
    }
    if (!html) {
      notes.push(`${site} could not be read`)
      return null
    }
    const verdict = verifyPracticeSite({
      text: visibleText(html),
      firstName: input.firstName,
      lastName: input.lastName,
      clinicName: input.clinicName,
      city: input.city,
    })
    if (!verdict.ok) {
      notes.push(`${site}: ${verdict.reason}`)
      return null
    }
    return { found: true, url: site, source, reason: verdict.reason }
  }

  const fromEmail = emailWebsiteCandidate(input.email)
  if (fromEmail) {
    const hit = await check(fromEmail, 'email domain')
    if (hit) return hit
  }

  for (const query of searchQueries(input)) {
    let urls: string[] = []
    try {
      urls = await deps.search(query)
    } catch {
      notes.push('web search was unavailable')
      continue
    }
    for (const url of urls.slice(0, 5)) {
      const hit = await check(url, 'web search')
      if (hit) return hit
    }
  }
  return {
    found: false,
    reason: notes.length ? `No website could be confirmed. ${notes.slice(0, 3).join('; ')}.` : 'No website could be found.',
  }
}
