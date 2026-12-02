import 'server-only'

import { Resend } from 'resend'
import { wrapEmail } from '@/lib/email-template'
import { escapeHtml } from '@/lib/jobs/posting-pure'
import { BILLING_LABEL, TIER_LABEL, TV_CHANGES_DEADLINE_DAY } from './plans.ts'
import { claimEmail, releaseEmail, type TvSubscription } from './store.ts'

export const TV_OWNER_EMAIL = 'drray@neurochirodirectory.com'
const FROM = 'Dr. Ray <ray@neurochirodirectory.com>'

/**
 * Like the membership agreement emails: production only, so a preview test never emails a doctor.
 * NEUROCHIRO_TV_EMAILS=true forces sending anywhere, =false turns it off everywhere.
 */
export function tvEmailsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NEUROCHIRO_TV_EMAILS === 'false') return false
  if (env.NEUROCHIRO_TV_EMAILS === 'true') return true
  return env.VERCEL_ENV === 'production'
}

function siteBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
}

export function intakeUrl(token: string, base: string = siteBase()): string {
  return `${base.replace(/\/$/, '')}/tv/intake/${token}`
}

function planLine(row: TvSubscription): string {
  return `${TIER_LABEL[row.tier]}, ${BILLING_LABEL[row.billing].toLowerCase()}, ${row.screens} TV${row.screens === 1 ? '' : 's'}${row.isMember ? ' (member price)' : ''}`
}

function signOff(): string {
  return '<p>Dr. Ray<br>NeuroChiro<br><a href="https://neurochiro.co">neurochiro.co</a></p>'
}

function addressText(row: TvSubscription): string {
  const a = row.shippingAddress
  if (!a) return 'Not given'
  return [row.shippingName, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ')
}

async function send(to: string[], subject: string, body: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY
  if (!key || to.length === 0) return false
  try {
    const result = await new Resend(key).emails.send({ from: FROM, to, replyTo: TV_OWNER_EMAIL, subject, html: wrapEmail(body) })
    if (result.error) {
      console.error('[neurochiro-tv] email failed', result.error.name || 'error')
      return false
    }
    return true
  } catch (error) {
    console.error('[neurochiro-tv] email failed', error instanceof Error ? error.name : 'error')
    return false
  }
}

function ownerTo(): string[] {
  return [(process.env.NEUROCHIRO_TV_NOTIFY_TO || TV_OWNER_EMAIL).trim()]
}

/** After payment: welcome + intake link to the doctor, a heads-up to Dr. Ray. Sends once per row. Never throws. */
export async function sendPaidEmails(row: TvSubscription): Promise<void> {
  if (!tvEmailsEnabled()) {
    console.info('[neurochiro-tv] paid emails not sent outside production', { id: row.id })
    return
  }
  if (!(await claimEmail(row.id, 'confirmation_emailed_at'))) return
  const link = intakeUrl(row.intakeToken)
  const first = (row.contactName || '').split(' ')[0] || 'Doctor'
  const doctorBody = `
    <h1>Welcome to NeuroChiro TV</h1>
    <p>Hi ${escapeHtml(first)},</p>
    <p>Thanks for signing up. Your plan: <strong>${escapeHtml(planLine(row))}</strong>.</p>
    <p>One quick step so we can set up your screen${row.screens === 1 ? '' : 's'} and ship your player box: tell us about your practice${row.tier === 'custom' ? ', upload your logo and share the services and offer you want patients to see' : ''}.</p>
    <p style="text-align:center;margin:28px 0;"><a href="${link}" style="display:inline-block;background:#D66829;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;">Finish your setup</a></p>
    <p>What happens next:</p>
    <ul>
      <li>We set up your player box and ship it to your office.</li>
      <li>You plug it into your TV's HDMI port and connect it to Wi-Fi.</li>
      <li>A fresh slideshow goes live on the 1st of every month, automatically.</li>
    </ul>
    <p>Questions? Just reply to this email.</p>
    ${signOff()}`
  const ok = await send([row.email], 'Welcome to NeuroChiro TV: finish your setup', doctorBody)
  if (!ok) {
    await releaseEmail(row.id, 'confirmation_emailed_at')
    return
  }
  const ownerBody = `
    <h1>New NeuroChiro TV signup</h1>
    <p><strong>${escapeHtml(row.contactName || row.email)}</strong> (${escapeHtml(row.email)})</p>
    <p>${escapeHtml(planLine(row))}</p>
    <p>Paid today: ${row.amountTotalCents != null ? `$${(row.amountTotalCents / 100).toLocaleString('en-US')}` : 'n/a'}</p>
    <p>Ship to: ${escapeHtml(addressText(row))}</p>
    <p>Intake not filled in yet. <a href="${siteBase()}/admin/tv">Open NeuroChiro TV admin</a></p>`
  await send(ownerTo(), `NeuroChiro TV signup: ${row.contactName || row.email}`, ownerBody)
}

/** After the intake form: confirmation to the doctor, details to Dr. Ray. Sends once per row. Never throws. */
export async function sendIntakeEmails(row: TvSubscription): Promise<void> {
  if (!tvEmailsEnabled()) {
    console.info('[neurochiro-tv] intake emails not sent outside production', { id: row.id })
    return
  }
  if (!(await claimEmail(row.id, 'intake_emailed_at'))) return
  const first = (row.contactName || '').split(' ')[0] || 'Doctor'
  const doctorBody = `
    <h1>We have your NeuroChiro TV details</h1>
    <p>Hi ${escapeHtml(first)},</p>
    <p>Thanks, ${escapeHtml(row.practiceName || 'your practice')} is all set on our side. We will set up your player box and email you when it ships.</p>
    ${row.tier === 'custom' ? `<p>Your custom slides: send changes by the ${TV_CHANGES_DEADLINE_DAY}th of each month and they go live on the 1st.</p>` : ''}
    <p>Need to change something? <a href="${intakeUrl(row.intakeToken)}">Update your details</a> or reply to this email.</p>
    ${signOff()}`
  await send([row.email], 'NeuroChiro TV: we have your details', doctorBody)
  const ownerBody = `
    <h1>NeuroChiro TV intake received</h1>
    <p><strong>${escapeHtml(row.practiceName || '')}</strong> · ${escapeHtml(planLine(row))}</p>
    <ul>
      <li>Contact: ${escapeHtml(row.contactName || '')}, ${escapeHtml(row.email)}${row.contactPhone ? `, phone ending ${escapeHtml(row.contactPhone.replace(/\D/g, '').slice(-4))}` : ''}</li>
      <li>Website: ${escapeHtml(row.website || 'n/a')}</li>
      <li>Ship to: ${escapeHtml(addressText(row))}</li>
      ${row.tier === 'custom' ? `<li>Brand colors: ${escapeHtml(row.brandColors || 'n/a')}</li><li>Services: ${escapeHtml(row.services || 'n/a')}</li><li>Offer: ${escapeHtml(row.offer || 'n/a')}</li><li>Logo: ${row.logoPath ? 'uploaded' : 'not uploaded'}</li>` : ''}
      <li>Notes: ${escapeHtml(row.notes || 'none')}</li>
    </ul>
    <p><a href="${siteBase()}/admin/tv">Open NeuroChiro TV admin</a></p>`
  await send(ownerTo(), `NeuroChiro TV intake: ${row.practiceName || row.email}`, ownerBody)
}
