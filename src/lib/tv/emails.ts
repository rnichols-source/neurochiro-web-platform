import 'server-only'

import { Resend } from 'resend'
import { wrapEmail } from '@/lib/email-template'
import { escapeHtml } from '@/lib/jobs/posting-pure'
import { BILLING_LABEL, TIER_LABEL, TV_CHANGES_DEADLINE_DAY } from './plans.ts'
import { claimEmail, releaseEmail, type TvSubscription } from './store.ts'
import { renderImpactBody, reportSubject, type ImpactReport } from './impact.ts'
import type { TvSlideRequest } from './request-store.ts'
import { KIND_LABEL } from './requests.ts'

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

export function requestUrl(token: string, base: string = siteBase()): string {
  return `${base.replace(/\/$/, '')}/tv/request/${token}`
}

/** Private billing page for an office: update the card, see invoices, or cancel, with no email needed. */
export function manageUrl(token: string, base: string = siteBase()): string {
  return `${base.replace(/\/$/, '')}/tv/manage/${token}`
}

/**
 * Monthly impact reports are OFF unless NEUROCHIRO_TV_IMPACT_REPORTS=true. Production alone does not turn them on,
 * so nothing goes to a doctor until Raymond says so.
 */
export function tvImpactReportsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NEUROCHIRO_TV_IMPACT_REPORTS === 'true' && tvEmailsEnabled(env)
}

function planLine(row: TvSubscription): string {
  return `${TIER_LABEL[row.tier]}, ${BILLING_LABEL[row.billing].toLowerCase()}, ${row.screens} TV${row.screens === 1 ? '' : 's'}${row.isMember ? ' (member price)' : ''}`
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
    <p>One quick step so we can set up your screen${row.screens === 1 ? '' : 's'} and ship your player box: tell us about your practice${row.tier === 'custom' ? ', upload your logo and photos, and share your review link, hours, socials, services and offer' : ''}.</p>
    <p style="text-align:center;margin:28px 0;"><a href="${link}" style="display:inline-block;background:#D66829;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;">Finish your setup</a></p>
    <p>What happens next:</p>
    <ul>
      <li>We set up your player box and ship it to your office.</li>
      <li>You plug it into your TV's HDMI port and connect it to Wi-Fi.</li>
      <li>Your loop plays on your screen all day and updates itself.</li>
    </ul>
    <p>Questions? Just reply to this email. You can update your card or cancel any time from <a href="${manageUrl(row.intakeToken)}">your billing page</a>.</p>`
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
    <p>Want a promo or event on your screen? <a href="${requestUrl(row.intakeToken)}">Send a promo request</a>. Need to update your card or cancel? <a href="${manageUrl(row.intakeToken)}">Open your billing page</a>. Keep this email: those links are yours.</p>`
  await send([row.email], 'NeuroChiro TV: we have your details', doctorBody)
  const ownerBody = `
    <h1>NeuroChiro TV intake received</h1>
    <p><strong>${escapeHtml(row.practiceName || '')}</strong> · ${escapeHtml(planLine(row))}</p>
    <ul>
      <li>Contact: ${escapeHtml(row.contactName || '')}, ${escapeHtml(row.email)}${row.contactPhone ? `, phone ending ${escapeHtml(row.contactPhone.replace(/\D/g, '').slice(-4))}` : ''}</li>
      <li>Website: ${escapeHtml(row.website || 'n/a')}</li>
      <li>Ship to: ${escapeHtml(addressText(row))}</li>
      ${row.tier === 'custom' ? `<li>Brand colors: ${escapeHtml(row.brandColors || 'n/a')}</li><li>Services: ${escapeHtml(row.services || 'n/a')}</li><li>Offer: ${escapeHtml(row.offer || 'n/a')}</li><li>Logo: ${row.logoPath ? 'uploaded' : 'not uploaded'}</li>` : ''}
      <li>Booking link: ${escapeHtml(row.intakeExtra?.bookingUrl || 'n/a')}</li>
      ${row.tier === 'custom' ? `<li>Google review link: ${escapeHtml(row.intakeExtra?.googleReviewUrl || 'n/a')}</li><li>Instagram: ${escapeHtml(row.intakeExtra?.instagramUrl || 'n/a')}</li><li>Facebook: ${escapeHtml(row.intakeExtra?.facebookUrl || 'n/a')}</li><li>Hours: ${escapeHtml(row.intakeExtra?.hours || 'n/a')}</li><li>Photos: ${row.intakeExtra?.photoPaths.length ?? 0} uploaded</li>` : ''}
      <li>Notes: ${escapeHtml(row.notes || 'none')}</li>
    </ul>
    <p><a href="${siteBase()}/admin/tv">Open NeuroChiro TV admin</a></p>`
  await send(ownerTo(), `NeuroChiro TV intake: ${row.practiceName || row.email}`, ownerBody)
}

function firstName(row: TvSubscription): string {
  return (row.contactName || '').split(' ')[0] || 'Doctor'
}

function longDay(value: string | null): string {
  if (!value) return ''
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })
}

/** When admin marks a box shipped: setup steps to the doctor. Sends once per row. Never throws. */
export async function sendShippedEmail(row: TvSubscription): Promise<void> {
  if (!tvEmailsEnabled()) return
  if (!(await claimEmail(row.id, 'shipped_emailed_at'))) return
  const tracking = row.trackingUrl && /^https:\/\//.test(row.trackingUrl)
    ? `<p><a href="${escapeHtml(row.trackingUrl)}">Track your box</a></p>`
    : ''
  const body = `
    <h1>Your NeuroChiro TV player is on the way</h1>
    <p>Hi ${escapeHtml(firstName(row))},</p>
    <p>Your player box${row.screens === 1 ? ' has' : 'es have'} shipped to ${escapeHtml(row.practiceName || 'your office')}.</p>
    ${tracking}
    <p>When it arrives, setup takes about five minutes:</p>
    <ol>
      <li>Plug the player into a free HDMI port on the TV, and into power with the cable in the box.</li>
      <li>Turn the TV on and switch it to that HDMI input.</li>
      <li>Connect the player to your office Wi-Fi when the screen asks. An ethernet cable works too.</li>
      <li>Your channel starts on its own within a few minutes. Leave the player plugged in so each new day's episode arrives.</li>
    </ol>
    <p>If the screen shows a code or a message instead of slides, reply to this email with a photo of the screen and we will sort it out.</p>`
  const ok = await send([row.email], 'NeuroChiro TV: your player shipped', body)
  if (!ok) await releaseEmail(row.id, 'shipped_emailed_at')
}

/** A new promo, spotlight or change request: receipt to the doctor, details to Dr. Ray. Never throws. */
export async function sendRequestEmails(row: TvSubscription, req: TvSlideRequest): Promise<void> {
  if (!tvEmailsEnabled()) {
    console.info('[neurochiro-tv] request emails not sent outside production', { id: req.id })
    return
  }
  const doctorBody = `
    <h1>We have your NeuroChiro TV request</h1>
    <p>Hi ${escapeHtml(firstName(row))},</p>
    <p>Request: <strong>${escapeHtml(req.title)}</strong> (${escapeHtml(KIND_LABEL[req.kind])}).</p>
    <p>Planned to go live: <strong>${escapeHtml(longDay(req.goLiveDate))}</strong>${req.endDate ? `, and it comes off the screen after ${escapeHtml(longDay(req.endDate))}` : ''}.</p>
    ${req.included ? '' : '<p>This one is beyond what your plan includes this month. We will reply with options before it goes live.</p>'}
    <p>We will email you a preview if anything needs a tweak. Reply to this email with any changes.</p>`
  await send([row.email], `NeuroChiro TV request received: ${req.title}`, doctorBody)
  const ownerBody = `
    <h1>NeuroChiro TV request</h1>
    <p><strong>${escapeHtml(row.practiceName || row.email)}</strong> · ${escapeHtml(planLine(row))}</p>
    <ul>
      <li>Kind: ${escapeHtml(KIND_LABEL[req.kind])}${req.included ? ' (included)' : ' (NOT included, needs a price or a no)'}</li>
      <li>Title: ${escapeHtml(req.title)}</li>
      <li>When: ${escapeHtml(req.whenText || 'n/a')} · Where: ${escapeHtml(req.whereText || 'n/a')}</li>
      <li>Details: ${escapeHtml(req.details || 'n/a')}</li>
      <li>Call to action: ${escapeHtml(req.cta || 'n/a')}</li>
      <li>Runs: ${escapeHtml(longDay(req.startDate) || 'n/a')} to ${escapeHtml(longDay(req.endDate) || 'n/a')} · go live ${escapeHtml(longDay(req.goLiveDate))}</li>
      <li>Photo: ${req.photoPath ? 'uploaded' : 'none'}</li>
    </ul>
    <p><a href="${siteBase()}/admin/tv">Open NeuroChiro TV admin</a></p>`
  await send(ownerTo(), `NeuroChiro TV request: ${row.practiceName || row.email}: ${req.title}`, ownerBody)
}

/** Status change the doctor should hear about (approved, needs changes, declined). Never throws. */
export async function sendRequestStatusEmail(row: TvSubscription, req: TvSlideRequest): Promise<void> {
  if (!tvEmailsEnabled()) return
  if (!['approved', 'needs_changes', 'declined'].includes(req.status)) return
  const line =
    req.status === 'approved'
      ? `It is approved and goes live ${escapeHtml(longDay(req.goLiveDate))}.`
      : req.status === 'needs_changes'
        ? 'It needs a small change before it can play in a waiting room.'
        : 'We are not able to run this one on NeuroChiro TV.'
  const body = `
    <h1>Update on your NeuroChiro TV request</h1>
    <p>Hi ${escapeHtml(firstName(row))},</p>
    <p>Your request <strong>${escapeHtml(req.title)}</strong>: ${line}</p>
    ${req.adminNote ? `<p>${escapeHtml(req.adminNote)}</p>` : ''}
    <p>Reply to this email with any questions, or <a href="${requestUrl(row.intakeToken)}">send a new request</a>.</p>`
  await send([row.email], `NeuroChiro TV: ${req.title}`, body)
}

/** Monthly reminder to Custom offices: spotlight and changes are due by the 20th. Caller dedupes per month. */
export async function sendChangesReminder(row: TvSubscription, goLiveMonthLabel: string): Promise<boolean> {
  if (!tvEmailsEnabled()) return false
  const body = `
    <h1>Your ${escapeHtml(goLiveMonthLabel)} spotlight</h1>
    <p>Hi ${escapeHtml(firstName(row))},</p>
    <p>Anything new you want patients to see in ${escapeHtml(goLiveMonthLabel)}? A new service, an event, a team member, an offer?</p>
    <p>Send it by the ${TV_CHANGES_DEADLINE_DAY}th and it goes live on the 1st.</p>
    <p style="text-align:center;margin:28px 0;"><a href="${requestUrl(row.intakeToken)}" style="display:inline-block;background:#D66829;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;">Send my update</a></p>
    <p>No changes? Nothing to do. Your current spotlight keeps running.</p>`
  return send([row.email], `NeuroChiro TV: your ${goLiveMonthLabel} spotlight is due by the ${TV_CHANGES_DEADLINE_DAY}th`, body)
}

/**
 * One monthly impact report to one office. Caller has already claimed the month for that office.
 * Returns false when reports are off or the send failed. Never throws.
 */
export async function sendImpactReport(row: TvSubscription, report: ImpactReport): Promise<boolean> {
  if (!tvImpactReportsEnabled()) return false
  const body = renderImpactBody(report, {
    dashboardUrl: `${siteBase()}/doctor/tv`,
    requestUrl: row.tier === 'custom' ? requestUrl(row.intakeToken) : null,
  })
  return send([row.email], reportSubject(report), body)
}
