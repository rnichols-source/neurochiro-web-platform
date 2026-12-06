/**
 * Jan 1 launch email for the NeuroChiro TV waitlist. Pure: safe in tests and in the send script.
 * Do not send from here. The script (scripts/tv-send-waitlist-launch.mjs) is dry-run unless --apply is passed.
 */
export const TV_LAUNCH_EMAIL_SUBJECT = 'NeuroChiro TV is open: start your waiting-room TV today'

export function launchWaitlistEmailHtml(input: { firstName?: string; siteBase?: string } = {}): string {
  const first = (input.firstName || '').trim() || 'there'
  const base = (input.siteBase || 'https://neurochiro.co').replace(/\/$/, '')
  return `
    <h1>NeuroChiro TV is open</h1>
    <p>Hi ${escapeHtml(first)},</p>
    <p>You asked us to let you know when NeuroChiro TV launched. It is open as of January 1, 2027.</p>
    <p>The first 33 NeuroChiro member offices lock in the founding price: Basic $33/mo or $330/yr, Custom $79/mo or $790/yr, plus a one-time setup or build fee. The page shows how many founding spots are left.</p>
    <p style="text-align:center;margin:28px 0;"><a href="${base}/tv" style="display:inline-block;background:#D66829;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;">See plans and start checkout</a></p>
    <p>Questions? Reply to this email.</p>
  `.trim()
}

export function launchWaitlistEmailText(input: { firstName?: string; siteBase?: string } = {}): string {
  const first = (input.firstName || '').trim() || 'there'
  const base = (input.siteBase || 'https://neurochiro.co').replace(/\/$/, '')
  return [
    `Hi ${first},`,
    '',
    'You asked us to let you know when NeuroChiro TV launched. It is open as of January 1, 2027.',
    '',
    'The first 33 NeuroChiro member offices lock in the founding price: Basic $33/mo or $330/yr, Custom $79/mo or $790/yr, plus a one-time setup or build fee. The page shows how many founding spots are left.',
    '',
    `See plans and start checkout: ${base}/tv`,
    '',
    'Questions? Reply to this email.',
  ].join('\n')
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
