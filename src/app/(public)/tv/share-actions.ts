'use server'

import { getDoctors } from '@/app/(public)/directory/actions'
import { createAdminClient } from '@/lib/supabase-admin'
import { listingDisplayName } from '@/lib/listing-display'
import { resolveStateCode } from '@/lib/resolve-state'
import { cleanShareQuery, isSafeSlug } from '@/lib/tv/patient-share'

export type ShareDoctorHit = {
  slug: string
  name: string
  clinic: string | null
  place: string
}

export type ShareSearchResult = { doctors: ShareDoctorHit[]; note: string }

const MAX_HITS = 8

/**
 * Public search behind /tv/share and /tv/find. Returns only what a public profile already shows:
 * display name, practice, city and state, and the profile slug. It reuses the directory search, so a listing that is
 * hidden, unapproved or a test account never appears.
 */
export async function searchDoctorsToShare(rawQuery: string): Promise<ShareSearchResult> {
  try {
    return await runSearch(rawQuery)
  } catch (error) {
    console.error('[TV_SHARE] search failed', error)
    return { doctors: [], note: 'The search is not available right now. Please try again in a minute.' }
  }
}

async function runSearch(rawQuery: string): Promise<ShareSearchResult> {
  const query = cleanShareQuery(typeof rawQuery === 'string' ? rawQuery : '')
  if (query.length < 2) return { doctors: [], note: 'Type a doctor, a practice, a city or a state.' }

  // "Boise, ID" and "Boise Idaho" both work: a trailing state narrows a city search.
  const words = query.split(' ')
  const last = words[words.length - 1]
  const trailingState = words.length > 1 ? resolveStateCode(last) : null
  const searchText = trailingState ? words.slice(0, -1).join(' ') : query

  const found = await getDoctors({ searchQuery: searchText, limit: 40 })
  if ('error' in found && found.error) return { doctors: [], note: 'The search is not available right now. Please try again in a minute.' }
  let rows = found.doctors as Array<{ id: string; slug?: string; state?: string; city?: string; clinic_name?: string; first_name?: string; last_name?: string }>
  if (trailingState) rows = rows.filter((row) => (row.state || '').toUpperCase() === trailingState)
  rows = rows.filter((row) => isSafeSlug(row.slug)).slice(0, MAX_HITS)
  if (rows.length === 0) return { doctors: [], note: 'No NeuroChiro doctors matched that. Try a nearby city, or a state.' }

  // Practice listings show the practice name, so look up the listing format for the people we are about to show.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any
  const { data } = await admin.from('doctors').select('id, listing_format').in('id', rows.map((row) => row.id))
  const format = new Map<string, string | null>(((data || []) as Array<{ id: string; listing_format: string | null }>).map((row) => [row.id, row.listing_format]))

  const doctors = rows.map((row) => ({
    slug: row.slug as string,
    name: listingDisplayName({ ...row, listing_format: format.get(row.id) ?? null }),
    clinic: row.clinic_name || null,
    place: [row.city, row.state].filter(Boolean).join(', '),
  }))
  return { doctors, note: '' }
}
