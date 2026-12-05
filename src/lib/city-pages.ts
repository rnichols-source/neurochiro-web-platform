import { STATE_NAMES, cityToSlug } from './city-data.ts'

/**
 * Which cities get a /chiropractor/<city> page, and where the page is centered.
 * Pure functions, so the sitemap and the page agree and tests can cover them.
 */

export type DoctorCityRow = {
  city: string | null
  state: string | null
  latitude?: number | null
  longitude?: number | null
}

export type CityPageEntry = {
  slug: string
  city: string
  state: string
  doctors: number
}

function usableState(state: string | null | undefined): string | null {
  const code = (state || '').trim().toUpperCase()
  return code.length === 2 && STATE_NAMES[code] ? code : null
}

/** One entry per city that has at least one doctor row. Rows without a real US state are skipped. */
export function collectCityPages(rows: DoctorCityRow[]): CityPageEntry[] {
  const found = new Map<string, CityPageEntry>()
  for (const row of rows) {
    const city = (row.city || '').replace(/\s+/g, ' ').trim()
    const state = usableState(row.state)
    if (!city || !state) continue
    const slug = cityToSlug(city, state)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*-[a-z]{2}$/.test(slug)) continue
    const existing = found.get(slug)
    if (existing) existing.doctors += 1
    else found.set(slug, { slug, city, state, doctors: 1 })
  }
  return [...found.values()].sort((a, b) => a.slug.localeCompare(b.slug))
}

/** Average of the doctor coordinates for one city slug. Used when the city is not in the static lookup. */
export function cityCenterFromRows(slug: string, rows: DoctorCityRow[]): { lat: number; lng: number } | null {
  let lat = 0
  let lng = 0
  let n = 0
  for (const row of rows) {
    const state = usableState(row.state)
    if (!row.city || !state) continue
    if (cityToSlug(row.city, state) !== slug) continue
    const la = Number(row.latitude)
    const ln = Number(row.longitude)
    if (!Number.isFinite(la) || !Number.isFinite(ln) || (la === 0 && ln === 0)) continue
    lat += la
    lng += ln
    n += 1
  }
  return n > 0 ? { lat: lat / n, lng: lng / n } : null
}
