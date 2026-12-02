import { resolveStateCode } from '../resolve-state.ts'
import { isBookingHost, isPublicHttpUrl } from './urls.ts'

const CREDENTIAL_TAIL = /[,\s]+(?:(?:D\.?\s?C\.?|M\.?\s?S\.?|B\.?\s?S\.?|DACNB|DICCP|DABCI|DACBN|CCSP|CCEP|FICPA|PhD|Ph\.D\.?|DC)\b\.?[,\s]*)+$/i

/** "Replogle, D.C." becomes "Replogle". Never returns an empty name. */
export function stripCredentials(lastName: string): string {
  const trimmed = (lastName || '').replace(/^\s*Dr\.?\s+/i, '').trim()
  const stripped = trimmed.replace(CREDENTIAL_TAIL, '').replace(/[,\s]+$/, '').trim()
  return stripped || trimmed
}

const NAME_PARTICLES = new Set(['de', 'la', 'le', 'del', 'della', 'di', 'da', 'van', 'von', 'der', 'den', 'st', 'mac', 'mc', 'bin', 'al', 'el'])

/**
 * Stripe gives one name field, so "Noah Daniel Williamson" is split into first
 * "Noah" and last "Daniel Williamson". When the practice's own pages call the
 * doctor "Dr. Noah Williamson", the last word is the surname.
 */
export function surnameFromMiddleName(firstName: string, lastName: string, dossier: string): string | null {
  const first = (firstName || '').trim()
  const tokens = (lastName || '').trim().split(/\s+/).filter(Boolean)
  if (!first || tokens.length < 2) return null
  if (tokens.some((token) => NAME_PARTICLES.has(token.toLowerCase().replace(/\.$/, '')))) return null
  const surname = tokens[tokens.length - 1]
  if (surname.length < 2) return null
  const esc = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const short = new RegExp(`\\bDr\\.?\\s+${esc(first)}\\s+${esc(surname)}\\b`, 'i')
  const full = new RegExp(`\\bDr\\.?\\s+${esc(first)}\\s+${tokens.map(esc).join('\\s+')}\\b`, 'i')
  if (short.test(dossier) && !full.test(dossier)) return surname
  return null
}

const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com',
  'aol.com', 'icloud.com', 'me.com', 'mac.com', 'comcast.net', 'verizon.net', 'att.net', 'sbcglobal.net',
  'bellsouth.net', 'cox.net', 'charter.net', 'earthlink.net', 'protonmail.com', 'proton.me', 'gmx.com',
  'mail.com', 'zoho.com', 'rocketmail.com', 'yahoo.co.uk', 'hotmail.co.uk', 'btinternet.com', 'sky.com',
  'shaw.ca', 'rogers.com', 'bell.net', 'telus.net', 'sympatico.ca', 'optonline.net', 'frontier.com',
])

const OUR_DOMAINS = ['neurochiro.co', 'neurochirodirectory.com', 'alignlife.com']

/** A business email domain is a strong lead on the clinic website. Free mail and our own domains are not. */
export function emailWebsiteCandidate(email: string): string {
  const domain = (email || '').trim().toLowerCase().split('@')[1] || ''
  if (!domain || !domain.includes('.')) return ''
  if (FREE_MAIL.has(domain)) return ''
  if (OUR_DOMAINS.some((ours) => domain === ours || domain.endsWith(`.${ours}`))) return ''
  return `https://${domain.replace(/^(?:mail|email|smtp)\./, '')}`
}

/** Sites that list many practices, so they are never "the doctor's website". */
const NOT_A_PRACTICE_SITE = [
  'facebook.com', 'instagram.com', 'linkedin.com', 'twitter.com', 'x.com', 'tiktok.com', 'youtube.com', 'pinterest.com',
  'yelp.com', 'healthgrades.com', 'vitals.com', 'webmd.com', 'doximity.com', 'zocdoc.com', 'mapquest.com',
  'yellowpages.com', 'bbb.org', 'wikipedia.org', 'google.com', 'bing.com', 'maps.apple.com', 'groupon.com',
  'neurochiro.co', 'neurochirodirectory.com', 'alignlife.com', 'chiro.org', 'findachiropractor.org',
  'thumbtack.com', 'angi.com', 'nextdoor.com', 'ratemds.com', 'usnews.com', 'psychologytoday.com', 'reddit.com',
  'opencare.com', 'chirodirectory.com', 'acatoday.org', 'foundationchiropractic.org', 'npino.com', 'npidb.org',
]

export function isPracticeSiteCandidate(url: string): boolean {
  if (!isPublicHttpUrl(url)) return false
  let host = ''
  try {
    host = new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return false
  }
  if (isBookingHost(host)) return false
  return !NOT_A_PRACTICE_SITE.some((domain) => host === domain || host.endsWith(`.${domain}`))
}

export type SiteCheckInput = {
  text: string
  firstName: string
  lastName: string
  clinicName: string
  city: string
}

/**
 * A discovered site is accepted only when its own text names the doctor, talks
 * about chiropractic, and matches at least one more thing we know (first name,
 * practice name or city). A wrong site on a paid listing is worse than none.
 */
export function verifyPracticeSite(input: SiteCheckInput): { ok: boolean; reason: string } {
  const text = input.text.toLowerCase()
  const surname = stripCredentials(input.lastName).toLowerCase().split(/\s+/).pop() || ''
  if (surname.length < 3) return { ok: false, reason: 'No usable last name to check the site against.' }
  if (!new RegExp(`\\b${surname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text)) {
    return { ok: false, reason: 'The page does not mention the doctor by last name.' }
  }
  if (!/chiropract|spinal|nervous system|adjustment/.test(text)) {
    return { ok: false, reason: 'The page does not look like a chiropractic practice.' }
  }
  const extras = [input.firstName, input.clinicName, input.city]
    .map((value) => (value || '').trim().toLowerCase())
    .filter((value) => value.length >= 3)
  if (extras.length && !extras.some((value) => text.includes(value))) {
    return { ok: false, reason: 'The page matches the last name but not the first name, practice name or city.' }
  }
  return { ok: true, reason: 'The page names the doctor and matches the listing.' }
}

/** "8078 Highway 100 37221" becomes street "8078 Highway 100" and zip "37221". */
export function splitTrailingZip(address: string): { street: string; zip: string } {
  const match = (address || '').trim().match(/^(.{4,}?)[,\s]+(\d{5}(?:-\d{4})?)$/)
  if (!match || !/[A-Za-z]/.test(match[1])) return { street: (address || '').trim(), zip: '' }
  return { street: match[1].replace(/[,\s]+$/, ''), zip: match[2] }
}

/** Full state names ("TENNESSEE", "England") become the stored code ("TN", "ENG"). Returns null when no change is needed. */
export function canonicalState(state: string, country: string): string | null {
  const value = (state || '').trim()
  if (!value) return null
  const code = resolveStateCode(value, country || 'US')
  if (!code || code === value) return null
  return code
}
