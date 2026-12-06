/**
 * NeuroChiro TV QR receipts. Pure: safe in server code, client code and node tests.
 *
 * Every QR on a NeuroChiro TV screen points at https://neurochiro.co/q/<code>. The code belongs to one office and
 * one slide, so a scan can be counted for the right doctor, then the patient is sent on to the doctor's profile
 * (or a neurochiro.co page) with attribution tags. Counts only: no patient is identified by a scan.
 */
import { createHash } from 'node:crypto'

/** No 0, 1, i, l or o, so a code is never misread off a screenshot. */
const CODE_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz'
export const QR_CODE_LENGTH = 7

export const QR_UTM_SOURCE = 'neurochiro_tv'
export const QR_UTM_MEDIUM = 'qr'

export function generateCode(random: (max: number) => number): string {
  let out = ''
  for (let i = 0; i < QR_CODE_LENGTH; i += 1) out += CODE_ALPHABET[random(CODE_ALPHABET.length)]
  return out
}

export function isValidCode(value: unknown): value is string {
  return typeof value === 'string' && /^[2-9a-hj-km-np-z]{7}$/.test(value)
}

/** The short link printed as a QR on screen. */
export function qrUrl(code: string, base = 'https://neurochiro.co'): string {
  return `${base.replace(/\/$/, '')}/q/${code}`
}

// ---------------------------------------------------------------------------------------------------------------
// Slide registry
// ---------------------------------------------------------------------------------------------------------------

export type QrTargetKind = 'profile' | 'path'

export type QrSlide = {
  key: string
  label: string
  kind: QrTargetKind
  /** Only for kind 'path': a path on neurochiro.co that opens for every patient, e.g. /learn/survival-mode. */
  path?: string
  /** True: the patient lands on a short "send a note to the office" page before the profile. */
  capture?: boolean
}

/**
 * Slides that carry a QR in every office's loop. Episodes put a placeholder in their copy, for example
 * {{QR:jan06-article}}, and the key after QR: must match a key here. A key that is not here yet is treated as an
 * ordinary profile QR, so a new episode never ships a dead code.
 */
export const QR_SLIDES: QrSlide[] = [
  { key: 'welcome', label: 'Welcome card', kind: 'profile' },
  { key: 'closing', label: 'Closing card: ask the office', kind: 'profile', capture: true },
  { key: 'review', label: 'Review card', kind: 'profile' },
  // Shared patient segments. The all-office loop prints these paths directly. A custom office can get a tracked code per slide.
  { key: 'recipe-week', label: 'Recipe of the week', kind: 'path', path: '/tv/recipes' },
  { key: 'stretch', label: 'Stretch of the day', kind: 'path', path: '/tv/stretch' },
  { key: 'kids', label: "Kids' corner", kind: 'path', path: '/tv/kids' },
  { key: 'tips', label: 'Sleep, screen time and stress tips', kind: 'path', path: '/tv/tips' },
  { key: 'questions', label: 'Questions to ask your doctor', kind: 'path', path: '/tv/questions' },
  { key: 'find-doctor', label: 'Find a doctor for family in another city', kind: 'path', path: '/tv/find' },
  // Custom offices: goes straight to this office's own doctor profile, where the Share button lives.
  { key: 'share-doctor', label: 'Share your chiropractor (own doctor profile)', kind: 'profile' },
  // Custom offices: go to the link the office gave at intake (see resolveScanTarget).
  { key: 'booking', label: 'Book a visit', kind: 'profile' },
  { key: 'instagram', label: 'Follow on Instagram', kind: 'profile' },
  { key: 'facebook', label: 'Follow on Facebook', kind: 'profile' },
]

const TOKEN_RE = /\{\{QR:([a-z0-9][a-z0-9-]{0,40})\}\}/g

/** Slide keys named by {{QR:key}} placeholders in a block of episode copy, in order, without repeats. */
export function extractQrTokens(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(TOKEN_RE)) if (!found.includes(match[1])) found.push(match[1])
  return found
}

export function slideFor(key: string): QrSlide {
  return QR_SLIDES.find((slide) => slide.key === key) ?? { key, label: key, kind: 'profile' }
}

export function isValidSlideKey(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,40}$/.test(value)
}

// ---------------------------------------------------------------------------------------------------------------
// Where a scan goes
// ---------------------------------------------------------------------------------------------------------------

export type QrDestinationInput = {
  slideKey: string
  kind: QrTargetKind
  path?: string | null
  /** The office's doctor slug, for /directory/<slug>. */
  doctorSlug?: string | null
  /** The office's short label for attribution, never a patient detail. */
  officeCode: string
  base?: string
}

/**
 * The page a scan lands on. Always on neurochiro.co. A profile target falls back to the TV page when the office
 * has no listing yet, so a scan never dead-ends.
 */
export function buildDestination(input: QrDestinationInput): string {
  const base = (input.base || 'https://neurochiro.co').replace(/\/$/, '')
  let path = '/tv'
  if (input.kind === 'path' && input.path && input.path.startsWith('/') && !input.path.startsWith('//')) path = input.path
  else if (input.doctorSlug && /^[a-z0-9-]+$/.test(input.doctorSlug)) path = `/directory/${input.doctorSlug}`
  const url = new URL(base + path)
  url.searchParams.set('utm_source', QR_UTM_SOURCE)
  url.searchParams.set('utm_medium', QR_UTM_MEDIUM)
  url.searchParams.set('utm_campaign', input.slideKey)
  url.searchParams.set('utm_content', input.officeCode)
  return url.toString()
}

// ---------------------------------------------------------------------------------------------------------------
// Office links (non-members, review, booking, socials)
// ---------------------------------------------------------------------------------------------------------------

export type OfficeLinks = {
  website?: string | null
  bookingUrl?: string | null
  googleReviewUrl?: string | null
  instagramUrl?: string | null
  facebookUrl?: string | null
}

/**
 * Slides that point at NeuroChiro member pages (a profile, the member finder, the share flow). An office that is not a
 * NeuroChiro member sends these scans to its own booking link or website instead.
 */
export const MEMBER_PAGE_SLIDES = new Set(['welcome', 'closing', 'review', 'share-doctor', 'find-doctor', 'booking'])

export function safeHttps(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}

export type ScanTarget = { kind: 'capture' } | { kind: 'url'; url: string }

/**
 * Where a scan goes, given the office. Members keep the profile and note-form behavior. A slide with a link the office
 * gave (review, booking, Instagram, Facebook) goes to that link. A non-member office has no NeuroChiro profile or lead
 * inbox, so its member-page slides go to its booking link, then its website, then the TV page.
 */
export function resolveScanTarget(input: QrDestinationInput & { capture: boolean; isMemberOffice: boolean; links: OfficeLinks }): ScanTarget {
  const { slideKey, links } = input
  const fallbackOffice = safeHttps(links.bookingUrl) || safeHttps(links.website)
  const direct: Record<string, string | null> = {
    review: safeHttps(links.googleReviewUrl),
    booking: safeHttps(links.bookingUrl) || (input.isMemberOffice ? null : fallbackOffice),
    instagram: safeHttps(links.instagramUrl),
    facebook: safeHttps(links.facebookUrl),
  }
  if (direct[slideKey]) return { kind: 'url', url: direct[slideKey] as string }
  if (!input.isMemberOffice && MEMBER_PAGE_SLIDES.has(slideKey) && fallbackOffice) return { kind: 'url', url: fallbackOffice }
  if (input.capture && input.isMemberOffice) return { kind: 'capture' }
  // A non-member office with no link yet: never send its patients to other doctors. The TV page is the safe landing.
  if (!input.isMemberOffice && MEMBER_PAGE_SLIDES.has(slideKey)) return { kind: 'url', url: buildDestination({ ...input, kind: 'profile', path: null, doctorSlug: null }) }
  return { kind: 'url', url: buildDestination({ ...input, doctorSlug: input.isMemberOffice ? input.doctorSlug : null }) }
}

// ---------------------------------------------------------------------------------------------------------------
// Counting
// ---------------------------------------------------------------------------------------------------------------

const BOT_RE =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|slackbot|discordbot|lighthouse|pagespeed|headless|wget|curl|python-requests|go-http-client|monitor|uptime/i

export function isBotAgent(userAgent: string | null | undefined): boolean {
  const value = (userAgent || '').trim()
  return value ? BOT_RE.test(value) : false
}

export type DeviceKind = 'ios' | 'android' | 'other'

export function deviceKind(userAgent: string | null | undefined): DeviceKind {
  const value = userAgent || ''
  if (/iphone|ipad|ipod/i.test(value)) return 'ios'
  if (/android/i.test(value)) return 'android'
  return 'other'
}

/**
 * One anonymous key per phone per code per day, so one patient scanning three times in a waiting room counts as
 * one visitor. The raw address is never stored.
 */
export function visitorHash(input: { ip: string; userAgent: string; code: string; day: string; secret: string }): string {
  return createHash('sha256').update(`${input.secret}|${input.day}|${input.code}|${input.ip}|${input.userAgent}`).digest('hex').slice(0, 32)
}

export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10)
}

// ---------------------------------------------------------------------------------------------------------------
// Roll-ups
// ---------------------------------------------------------------------------------------------------------------

export type ScanRow = { slideKey: string; visitorHash: string; scannedAt: string; isBot: boolean }

export type SlideTotal = { slideKey: string; label: string; scans: number; visitors: number }

export type ScanSummary = {
  scans: number
  visitors: number
  bySlide: SlideTotal[]
  byDay: { day: string; scans: number }[]
}

/** Counts non-bot scans. "Visitors" counts each anonymous key once per slide, per day. */
export function summarizeScans(rows: ScanRow[]): ScanSummary {
  const human = rows.filter((row) => !row.isBot)
  const slideScans = new Map<string, number>()
  const slideVisitors = new Map<string, Set<string>>()
  const allVisitors = new Set<string>()
  const dayScans = new Map<string, number>()
  for (const row of human) {
    slideScans.set(row.slideKey, (slideScans.get(row.slideKey) || 0) + 1)
    const day = row.scannedAt.slice(0, 10)
    const key = `${day}|${row.visitorHash}`
    if (!slideVisitors.has(row.slideKey)) slideVisitors.set(row.slideKey, new Set())
    slideVisitors.get(row.slideKey)!.add(key)
    allVisitors.add(`${key}|${row.slideKey}`)
    dayScans.set(day, (dayScans.get(day) || 0) + 1)
  }
  const bySlide: SlideTotal[] = [...slideScans.entries()]
    .map(([slideKey, scans]) => ({ slideKey, label: slideFor(slideKey).label, scans, visitors: slideVisitors.get(slideKey)?.size || 0 }))
    .sort((a, b) => b.scans - a.scans || a.slideKey.localeCompare(b.slideKey))
  const byDay = [...dayScans.entries()].map(([day, scans]) => ({ day, scans })).sort((a, b) => a.day.localeCompare(b.day))
  return { scans: human.length, visitors: allVisitors.size, bySlide, byDay }
}
