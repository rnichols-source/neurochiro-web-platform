import { randomBytes } from 'node:crypto'

/** Personal signing link: /agreement/sign/<token>. No login. The token is the key, so it is long and random. */
export const SIGN_PATH_PREFIX = '/agreement/sign/'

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

export function siteBase(env: Record<string, string | undefined> = process.env): string {
  return (env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

export function signingUrl(token: string, base: string = siteBase()): string {
  return `${base.replace(/\/$/, '')}${signingPath(token)}`
}
