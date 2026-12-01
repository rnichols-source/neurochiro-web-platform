import 'server-only'
import { wrapEmail } from '@/lib/email-template'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char))
}

export function teamJoinUrl(token: string): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
  return `${site}/team/join?token=${encodeURIComponent(token)}`
}

/** Sends the one time join link. Returns false when the email could not be sent. */
export async function sendTeamInviteEmail(input: {
  to: string
  name: string | null
  clinicName: string | null
  inviterName: string
  token: string
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY
  if (!key) return false
  try {
    const { Resend } = await import('resend')
    const resend = new Resend(key)
    const from = process.env.RESEND_FROM_EMAIL || 'NeuroChiro <hello@neurochiro.co>'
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
    return !result.error
  } catch {
    return false
  }
}
