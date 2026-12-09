/**
 * Limited "coordinator" access to the admin area.
 *
 * A coordinator is a person who is not admin staff but can open the
 * Instagram patient matching board (/admin/instagram), read it, and mark
 * people sent. Nothing else in admin.
 *
 * Access needs both of these, so one alone is never enough:
 * 1. An active row in public.admin_coordinators (service role only).
 * 2. The app_metadata flag below in the person's verified session token.
 *    Only the service role can write app_metadata, so a person cannot add
 *    or remove it themselves. The grant SQL function sets it.
 *
 * Middleware sends any session carrying the flag back to the board from
 * every other /admin path, so client navigation inside the admin layout
 * cannot reach other admin pages.
 */

export const COORDINATOR_CLAIM = 'neurochiro_coordinator'
export const COORDINATOR_SCOPE_INSTAGRAM = 'instagram_board'
export const COORDINATOR_HOME = '/admin/instagram'
export const DEFAULT_COORDINATOR_NAME = 'Kenna'

/** Only the board itself. Not sub paths, not other admin pages. */
export function isCoordinatorPath(path: string | null | undefined): boolean {
  if (!path) return false
  const clean = path.split('?')[0].split('#')[0].replace(/\/+$/, '')
  return clean === COORDINATOR_HOME
}

/** True when verified token app_metadata carries the coordinator flag. */
export function hasCoordinatorClaim(appMetadata: unknown): boolean {
  if (!appMetadata || typeof appMetadata !== 'object') return false
  return (appMetadata as Record<string, unknown>)[COORDINATOR_CLAIM] === true
}

/** Where middleware should send a coordinator, or null to let them through. */
export function coordinatorRedirect(path: string, appMetadata: unknown): string | null {
  if (!path.startsWith('/admin')) return null
  if (!hasCoordinatorClaim(appMetadata)) return null
  return isCoordinatorPath(path) ? null : COORDINATOR_HOME
}

export type CoordinatorGrant = {
  displayName: string
  scopes: string[]
  revokedAt: string | null
}

export function grantAllowsBoard(grant: CoordinatorGrant | null | undefined): boolean {
  if (!grant) return false
  if (grant.revokedAt) return false
  return grant.scopes.includes(COORDINATOR_SCOPE_INSTAGRAM)
}

const DASHES = /[\u2012\u2013\u2014\u2015\u2212]/g

/** A safe first name for message templates: no dashes, no line breaks, short. */
export function cleanCoordinatorName(value: string | null | undefined): string {
  const name = String(value || '')
    .replace(DASHES, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\p{L}\p{M}' .]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
    .trim()
  return name || DEFAULT_COORDINATOR_NAME
}

/** "Kenna on Dr. Ray's NeuroChiro team" */
export function coordinatorSignOff(name?: string | null): string {
  return `${cleanCoordinatorName(name)} on Dr. Ray's NeuroChiro team`
}

export function normalizeCoordinatorEmail(value: string | null | undefined): string | null {
  const email = String(value || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}
