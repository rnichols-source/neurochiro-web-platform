import 'server-only'
import { wrapEmail } from '@/lib/email-template'
import { TRANSACTIONAL_FROM } from '@/lib/email-sender'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char))
}

export function teamJoinUrl(token: string): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
  return `${site}/team/join?token=${encodeURIComponent(token)}`
}

export type TeamInviteSendResult = { sent: true; error: null } | { sent: false; error: string }

/** Turns a Resend error or a thrown error into a short message for the logs and the team log. */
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

/** Sends the one time join link. Reports whether it went out, and why not when it did not. */

export async function sendTeamInviteEmail(input: {
  to: string
  name: string | null
  clinicName: string | null
  inviterName: string
  token: string
}): Promise<TeamInviteSendResult> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    const error = 'RESEND_API_KEY is not set'
    console.error('[team-invite] email not sent:', error)
    return { sent: false, error }
  }
  try {
    const { Resend } = await import('resend')
    const resend = new Resend(key)
    const from = TRANSACTIONAL_FROM
    const clinic = input.clinicName || 'your office'
    const link = teamJoinUrl(input.token)
    const hello = input.name ? `Hi ${escapeHtml(input.name.split(' ')[0])},` : 'Hi,'
    const body = `
      <h1>You have your own NeuroChiro login</h1>
      <p>${hello}</p>
      <p>${escapeHtml(input.inviterName)} added you to the team for <strong>${escapeHtml(clinic)}</strong> on NeuroChiro.</p>
      <p>Tap the button to set your password. Your login is yours alone. Please do not share it.</p>
      <p><a href="${link}" style="display:inline-block;background:#D66829;color:#ffffff;padding:14px 24px;border-radius:12px;font-weight:900;text-decoration:none;">Set up my login</a></p>
      <p>This link works once and ends in 7 days. If you did not expect this, you can ignore this email.</p>
    `
    const result = await resend.emails.send({
      from,
      to: input.to,
      subject: `Your login for ${clinic} on NeuroChiro`,
      html: wrapEmail(body),
      text: `${input.inviterName} added you to the team for ${clinic} on NeuroChiro. Set your password here: ${link}\n\nThis link works once and ends in 7 days. If you did not expect this, you can ignore this email.`,
    })
    if (result.error) {
      const error = describeEmailError(result.error)
      console.error('[team-invite] Resend rejected the invite email:', error)
      return { sent: false, error }
    }
    return { sent: true, error: null }
  } catch (caught) {
    const error = describeEmailError(caught)
    console.error('[team-invite] invite email failed:', error)
    return { sent: false, error }
  }
}
