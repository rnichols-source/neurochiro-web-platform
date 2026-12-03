const SITE = 'https://neurochiro.co'

/** Same-site relative path only. Rejects protocol-relative and off-site URLs. */
export function safeReturnPath(input: string | null | undefined): string | null {
  if (input == null) return null
  const value = input.trim()
  if (!value.startsWith('/')) return null
  if (value.startsWith('//')) return null
  if (value.includes('\\')) return null
  if (value.includes('://')) return null
  if (/[\u0000-\u001F\u007F]/.test(value)) return null

  let decoded = value
  try {
    decoded = decodeURIComponent(value)
  } catch {
    return null
  }
  if (!decoded.startsWith('/') || decoded.startsWith('//')) return null
  if (decoded.includes('\\') || decoded.includes('://')) return null
  if (/[\u0000-\u001F\u007F]/.test(decoded)) return null

  let url: URL
  try {
    url = new URL(value, SITE)
  } catch {
    return null
  }
  if (url.origin !== SITE) return null
  if (url.username || url.password) return null
  const path = `${url.pathname}${url.search}${url.hash}`
  if (!path.startsWith('/') || path.startsWith('//')) return null
  if (path.includes('\\') || path.includes('://')) return null
  return path
}

/** Login URL that returns to a same-site path. Falls back to the application. */
export function loginPathWithReturn(returnPath: string | null | undefined): string {
  const next = safeReturnPath(returnPath) || '/doctor/apply'
  return `/login?next=${encodeURIComponent(next)}`
}

export const ONBOARDING_VIDEOS_PATH = '/doctor/welcome-videos'

/**
 * Login URL for a logged-out visit to a protected page.
 * Always carries a same-site next path so login, Google, and password
 * reset can send the person back where they started.
 */
export function unauthenticatedLoginPath(input: {
  path: string
  search?: string
  hadAuthCookie?: boolean
}): string {
  const login = loginPathWithReturn(`${input.path || ''}${input.search || ''}`)
  if (!input.hadAuthCookie) return login
  const params = new URLSearchParams(login.slice(login.indexOf('?') + 1))
  params.set('error', 'session_expired')
  return `/login?${params.toString()}`
}

/**
 * Where to send someone after they set a password.
 * A requested same-site next wins. Otherwise a doctor who has not
 * finished the onboarding videos goes to the videos page.
 */
export function postPasswordReturnPath(input: {
  requestedNext?: string | null
  isDoctor?: boolean
  videosFinished?: boolean
}): string | null {
  const requested = safeReturnPath(input.requestedNext)
  if (requested) return requested
  if (input.isDoctor && !input.videosFinished) return ONBOARDING_VIDEOS_PATH
  return null
}
