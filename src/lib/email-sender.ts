/**
 * The transactional sender the rest of the site uses. Its domain,
 * neurochirodirectory.com, is verified in Resend. The bare neurochiro.co domain
 * is not, so Resend rejects sends from addresses like hello@neurochiro.co.
 */
export const TRANSACTIONAL_FROM = 'NeuroChiro <support@neurochirodirectory.com>'

/** Seminar emails keep the "NeuroChiro Seminars" display name on the same verified domain. */
export const SEMINARS_FROM = 'NeuroChiro Seminars <support@neurochirodirectory.com>'

/** Turns a Resend error or a thrown error into a short message for the logs. */
export function describeEmailError(error: unknown): string {
  if (!error) return 'Unknown email error'
  if (typeof error === 'string') return error.slice(0, 500)
  if (error instanceof Error) return `${error.name}: ${error.message}`.slice(0, 500)
  if (typeof error === 'object') {
    const e = error as { name?: unknown; message?: unknown; statusCode?: unknown }
    const name = typeof e.name === 'string' ? e.name : ''
    const message = typeof e.message === 'string' ? e.message : ''
    const status = typeof e.statusCode === 'number' ? ` (HTTP ${e.statusCode})` : ''
    const text = [name, message].filter(Boolean).join(': ')
    return (text || 'Unknown email error') + status
  }
  return 'Unknown email error'
}

/**
 * Resend does not throw when it rejects a send. It returns { error }. Call this
 * right after emails.send so the rejection is logged and callers can react.
 * Never throws itself.
 */
export function logResendResult(label: string, result: { error?: unknown } | null | undefined): string | null {
  if (!result || !result.error) return null
  const error = describeEmailError(result.error)
  console.error(`${label} Resend rejected the email: ${error}`)
  return error
}
