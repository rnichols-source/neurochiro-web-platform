import { randomBytes } from 'node:crypto'

/** Personal signing link: /agreement/sign/<token>. No login. The token is the key, so it is long and random. */
export const SIGN_PATH_PREFIX = '/agreement/sign/'

/** Public origin used in emails and on signing links. www and preview hosts are rewritten to this. */
export const PUBLIC_SITE_ORIGIN = 'https://neurochiro.co'

/** 32 random bytes, URL safe (43 characters). */
export function newSigningToken(): string {
  return randomBytes(32).toString('base64url')
}

export function looksLikeToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{32,64}$/.test(value)
}

export function signingPath(token: string): string {
  return `${SIGN_PATH_PREFIX}${token}`
}

/**
 * Origin for a personal signing link.
 * Production, www, and Vercel preview hosts all become neurochiro.co so a welcome email
 * never goes out with a URL the email template will later drop.
 * localhost is kept so the form can be tried on a local server.
 */
export function publicSigningOrigin(base?: string | null): string {
  const raw = (base || '').trim().replace(/\/$/, '')
  if (/^https?:\/\/localhost(:\d+)?$/i.test(raw) || /^https?:\/\/127\.0\.0\.1(:\d+)?$/i.test(raw)) return raw
  return PUBLIC_SITE_ORIGIN
}

export function siteBase(env: Record<string, string | undefined> = process.env): string {
  return publicSigningOrigin(env.NEXT_PUBLIC_SITE_URL)
}

export function signingUrl(token: string, base: string = siteBase()): string {
  return `${publicSigningOrigin(base)}${signingPath(token)}`
}

/**
 * A trusted public signing URL, or an empty string.
 * Accepts www and a trailing slash, and always returns the neurochiro.co form.
 */
export function canonicalizeSigningUrl(value: string | undefined): string {
  const url = (value || '').trim()
  const match = url.match(/^https:\/\/(?:www\.)?neurochiro\.co\/agreement\/sign\/([A-Za-z0-9_-]{32,64})\/?$/i)
  return match ? `${PUBLIC_SITE_ORIGIN}${SIGN_PATH_PREFIX}${match[1]}` : ''
}
