/**
 * Local copy for /chiropractor/<city> pages.
 *
 * Every sentence is built from rows we already loaded for the page: the
 * verified doctors near the city, their distances, and the fields they filled
 * in on their own profiles. Nothing is estimated. A clause with no data is
 * left out instead of being filled with a guess.
 */

export type CityDoctorFact = {
  name: string
  city: string | null
  state: string | null
  distance_miles: number
  accepting_new_patients?: boolean | null
  offers_telehealth?: boolean | null
  accepts_walkins?: boolean | null
  specialties?: string[] | null
}

export type CityFacts = {
  city: string
  state: string
  stateName: string
  total: number
  inCity: number
  within15: number
  accepting: number
  telehealth: number
  walkins: number
  nearest: { name: string; miles: number } | null
  focus: { label: string; count: number }[]
}

export type NearbyCityFact = { city: string; state: string; slug: string }

export type CityFaq = { q: string; a: string }

/** Labels that say the same thing as the whole directory, so they add nothing on a city page. */
const SKIP_FOCUS = new Set(['nervous system focused'])

export function plural(n: number, one: string, many: string = `${one}s`): string {
  return n === 1 ? one : many
}

function same(a: string | null | undefined, b: string): boolean {
  return (a || '').trim().toLowerCase() === b.trim().toLowerCase()
}

export function summarizeCityDoctors(
  city: string,
  state: string,
  stateName: string,
  doctors: CityDoctorFact[],
): CityFacts {
  const sorted = [...doctors].sort((a, b) => a.distance_miles - b.distance_miles)
  const focusCounts = new Map<string, number>()
  for (const doctor of sorted) {
    const seen = new Set<string>()
    for (const raw of doctor.specialties || []) {
      const label = String(raw || '').replace(/\s+/g, ' ').trim()
      if (!label || label.length > 40 || SKIP_FOCUS.has(label.toLowerCase())) continue
      if (seen.has(label.toLowerCase())) continue
      seen.add(label.toLowerCase())
      focusCounts.set(label, (focusCounts.get(label) || 0) + 1)
    }
  }
  const focus = [...focusCounts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 4)

  return {
    city,
    state,
    stateName,
    total: sorted.length,
    inCity: sorted.filter((d) => same(d.city, city) && same(d.state, state)).length,
    within15: sorted.filter((d) => d.distance_miles <= 15).length,
    accepting: sorted.filter((d) => d.accepting_new_patients === true).length,
    telehealth: sorted.filter((d) => d.offers_telehealth === true).length,
    walkins: sorted.filter((d) => d.accepts_walkins === true).length,
    nearest: sorted[0] ? { name: sorted[0].name, miles: Math.round(sorted[0].distance_miles) } : null,
    focus,
  }
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('')
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

/** Short paragraphs for the top of a city page that has doctors within 30 miles. */
export function cityIntroParagraphs(facts: CityFacts, nearby: NearbyCityFact[] = []): string[] {
  const { city, total } = facts
  if (total === 0) return []

  const first: string[] = [
    `${total} ${plural(total, 'nervous system chiropractor')} on NeuroChiro ${plural(total, 'serves', 'serve')} patients within 30 miles of ${city}, ${facts.stateName}.`,
  ]
  if (facts.inCity > 0) first.push(`${facts.inCity} ${plural(facts.inCity, 'is', 'are')} in ${city} itself.`)
  if (facts.within15 > 0 && facts.within15 !== total) first.push(`${facts.within15} ${plural(facts.within15, 'is', 'are')} within 15 miles.`)
  if (facts.accepting > 0) first.push(`${facts.accepting} ${plural(facts.accepting, 'is', 'are')} listed as accepting new patients.`)

  const paragraphs = [first.join(' ')]

  const services: string[] = []
  if (facts.telehealth > 0) services.push(`${facts.telehealth} ${plural(facts.telehealth, 'offers', 'offer')} telehealth`)
  if (facts.walkins > 0) services.push(`${facts.walkins} ${plural(facts.walkins, 'accepts', 'accept')} walk-ins`)
  if (services.length > 0) {
    paragraphs.push(`Among the doctors listed here, ${joinList(services)}. Details vary by office, so check each profile before you go.`)
  }

  if (facts.focus.length > 0) {
    const parts = facts.focus.map((f) => `${f.label} (${f.count})`)
    paragraphs.push(`Focus areas the doctors chose for their own profiles: ${joinList(parts)}.`)
  }

  if (nearby.length > 0) {
    paragraphs.push(`Patients near ${city} also look in ${joinList(nearby.slice(0, 3).map((n) => `${n.city}, ${n.state}`))}.`)
  }
  return paragraphs
}

/** Questions that depend on this city's real numbers. The generic ones live on the page. */
export function cityDataFaqs(facts: CityFacts): CityFaq[] {
  const { city, total } = facts
  const faqs: CityFaq[] = []

  if (total > 0) {
    faqs.push({
      q: `How many nervous system chiropractors are near ${city}?`,
      a: `NeuroChiro lists ${total} verified ${plural(total, 'doctor')} within 30 miles of ${city}, ${facts.stateName}${facts.inCity > 0 ? `, and ${facts.inCity} ${plural(facts.inCity, 'is', 'are')} in ${city} itself` : ''}. The count updates as new doctors join.`,
    })
    if (facts.nearest) {
      faqs.push({
        q: `Who is the closest nervous system chiropractor to ${city}?`,
        a: `${facts.nearest.name} is the closest listed doctor, about ${facts.nearest.miles} ${plural(facts.nearest.miles, 'mile')} from the center of ${city}.`,
      })
    }
    if (facts.accepting > 0) {
      faqs.push({
        q: `Are any of them accepting new patients?`,
        a: `${facts.accepting} of the ${total} ${plural(total, 'doctor')} listed near ${city} ${plural(facts.accepting, 'is', 'are')} marked as accepting new patients right now. Each profile has a button to request an appointment.`,
      })
    }
  } else if (facts.nearest) {
    faqs.push({
      q: `Is there a nervous system chiropractor in ${city}?`,
      a: `Not yet within 30 miles. The closest listed doctor is ${facts.nearest.name}, about ${facts.nearest.miles} ${plural(facts.nearest.miles, 'mile')} away. You can join the patient list and we will email you when a doctor joins near ${city}.`,
    })
  }
  return faqs
}
