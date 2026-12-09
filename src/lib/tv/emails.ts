import 'server-only'

import { Resend } from 'resend'
import { wrapEmail } from '@/lib/email-template'
import { escapeHtml } from '@/lib/jobs/posting-pure'
import { TV_CONTACT_EMAIL } from './contact.ts'
import { isPrepayPeriod, TV_PLAN_START_LABEL, TV_PREPAID_ENDS_LABEL } from './prepay.ts'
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

/** Notices to Dr. Ray. These can send on a preview (they never go to a doctor). */
async function sendOwner(subject: string, body: string): Promise<boolean> {
  return send(ownerTo(), subject, body)
}

function boxShipsCopy(): string {
  if (isPrepayPeriod()) return `We set up your player box and ship it in late December to the US office address you gave at checkout, so it is ready by ${TV_PLAN_START_LABEL}. Shipping is US only.`
  return 'We set up your player box and ship it to the US office address you gave at checkout. Shipping is US only.'
}

/** Plan dates line for the welcome email during the prepay period. Empty after the plan start. */
function reservationDatesHtml(row: TvSubscription): string {
  if (!isPrepayPeriod()) return ''
  return `<p>Your spot is reserved. Your plan starts <strong>${TV_PLAN_START_LABEL}</strong>. ${row.billing === 'annual' ? `Today's payment covers your first year, January 1, 2027 to January 1, 2028, and your next charge is on ${TV_PREPAID_ENDS_LABEL.annual}.` : `Today's payment covers your first month, January 2027, and your next charge is on ${TV_PREPAID_ENDS_LABEL.monthly}.`} Nothing is charged for December. If you change your mind, cancel before ${TV_PLAN_START_LABEL} from <a href="${manageUrl(row.intakeToken)}">your billing page</a> for a full refund.</p>`
}

/** A reservation was canceled and refunded before the plan start. Doctor gets a receipt (production only); Dr. Ray always hears. */
export async function sendPrelaunchRefundEmail(row: TvSubscription, refundedCents: number, ok: boolean): Promise<void> {
  const amount = `$${(refundedCents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
  if (ok && tvEmailsEnabled()) {
    await send([row.email], 'NeuroChiro TV: your reservation is canceled and refunded', `
      <h1>Your NeuroChiro TV reservation is canceled</h1>
      <p>Hi ${escapeHtml(firstName(row))},</p>
      <p>We canceled your reservation and refunded ${escapeHtml(amount)} in full. Refunds usually show on your card in 5 to 10 business days.</p>
      <p>If a player box already reached you, reply to this email and we will send a prepaid return label.</p>
      <p>Changed your mind again? You can reserve any time at <a href="${siteBase()}/tv">neurochiro.co/tv</a>.</p>`)
  }
  await sendOwner(`NeuroChiro TV: reservation ${ok ? 'refunded' : 'REFUND NEEDED'} (${row.contactName || row.email})`, `
    <h1>NeuroChiro TV reservation canceled before ${TV_PLAN_START_LABEL}</h1>
    <p><strong>${escapeHtml(row.contactName || row.email)}</strong> (${escapeHtml(row.email)}), ${escapeHtml(planLine(row))}</p>
    <p>${ok ? `Refunded automatically: ${escapeHtml(amount)}.` : 'The automatic refund did NOT finish. Refund this customer in Stripe by hand and cancel the subscription if it is still active.'}</p>
    <p>Ship to: ${escapeHtml(addressText(row))}. If the box already shipped, arrange a return.</p>
    <p><a href="${siteBase()}/admin/tv">Open NeuroChiro TV admin</a></p>`)
}

/** A NeuroChiro TV subscription was canceled before the plan start some other way (Stripe portal or dashboard). Never throws. */
export async function sendPrelaunchCancelNotice(subscriptionId: string, email: string | null): Promise<void> {
  try {
    await sendOwner(`NeuroChiro TV: canceled before ${TV_PLAN_START_LABEL}, refund by hand`, `
      <h1>NeuroChiro TV reservation canceled outside the refund button</h1>
      <p>Subscription ${escapeHtml(subscriptionId)}${email ? ` (${escapeHtml(email)})` : ''} was canceled before ${TV_PLAN_START_LABEL} without the automatic refund.</p>
      <p>The page promises a full refund before ${TV_PLAN_START_LABEL}. Refund the setup or build fee and the prepaid period in Stripe.</p>`)
  } catch {
    // never throw from a webhook helper
  }
}

export async function sendWaitlistFallbackEmail(input: { email: string; name: string | null; practice: string | null; tierInterest: string | null; isMember: boolean }): Promise<boolean> {
  const body = `
    <h1>NeuroChiro TV waitlist (table missing)</h1>
    <p>A visitor joined the waitlist but the tv_waitlist table is not set up yet. Add them by hand, then apply the waitlist migration.</p>
    <ul>
      <li>Email: ${escapeHtml(input.email)}</li>
      <li>Name: ${escapeHtml(input.name || 'n/a')}</li>
      <li>Practice: ${escapeHtml(input.practice || 'n/a')}</li>
      <li>Interest: ${escapeHtml(input.tierInterest || 'n/a')}</li>
      <li>Member check: ${input.isMember ? 'yes' : 'no'}</li>
    </ul>`
  return sendOwner(`NeuroChiro TV waitlist: ${input.email}`, body)
}

export async function sendMemberFlagEmail(input: { email: string; name: string | null; note: string | null }): Promise<boolean> {
  const body = `
    <h1>NeuroChiro TV member check miss</h1>
    <p>Someone on /tv said they are a NeuroChiro member, but the email check did not match an active membership. They were not charged.</p>
    <ul>
      <li>Email they tried: ${escapeHtml(input.email)}</li>
      <li>Name: ${escapeHtml(input.name || 'n/a')}</li>
      <li>Note: ${escapeHtml(input.note || 'none')}</li>
    </ul>
    <p>If they are a member, update the email on their account or write them back from ${escapeHtml(TV_CONTACT_EMAIL)}.</p>`
  return sendOwner(`NeuroChiro TV: member email check miss (${input.email})`, body)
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
    ${reservationDatesHtml(row)}
    <p>Here is what happens next.</p>
    <ol>
      <li>${row.tier === 'custom' ? `Fill in your Custom intake form: your logo, colors, photos, review link, hours, socials, services and offer. We use that to build your loop.` : `Fill in a short setup form with your practice details so we can set up your screen${row.screens === 1 ? '' : 's'}.`}</li>
      <li>${escapeHtml(boxShipsCopy())}</li>
      <li>When the box arrives, you will get a setup email. Plug the player into a free HDMI port and into power, turn the TV to that input, and connect it to office Wi-Fi (or ethernet). Your loop starts on its own. Pairing in Yodeck is done on our side.</li>
      <li>Update your card or cancel any time${isPrepayPeriod() ? ` (a full refund before ${TV_PLAN_START_LABEL})` : ''} from <a href="${manageUrl(row.intakeToken)}">your billing page</a>${row.isMember ? `, or open <a href="${siteBase()}/doctor/tv">NeuroChiro TV in your member portal</a>` : ''}.</li>
    </ol>
    <p style="text-align:center;margin:28px 0;"><a href="${link}" style="display:inline-block;background:#D66829;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;">${row.tier === 'custom' ? 'Add your branding' : 'Finish your setup'}</a></p>
    <p>Questions? Reply to this email, or write ${escapeHtml(TV_CONTACT_EMAIL)}.</p>`
  const ok = await send([row.email], isPrepayPeriod() ? 'Your NeuroChiro TV spot is reserved: finish your setup' : 'Welcome to NeuroChiro TV: finish your setup', doctorBody)
  if (!ok) {
    await releaseEmail(row.id, 'confirmation_emailed_at')
    return
  }
  const ownerBody = `
    <h1>New NeuroChiro TV ${isPrepayPeriod() ? 'reservation (plan starts ' + TV_PLAN_START_LABEL + ')' : 'signup'}</h1>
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
  // Only the network name is ever mentioned here. The WiFi password is never put in an email.
  const wifiStep = row.wifiSsid && row.wifiSecurity !== null
    ? `We set up the player for the WiFi network you gave us (${escapeHtml(row.wifiSsid)}), so it should connect on its own. If the screen asks for WiFi, choose that network and enter your password. An ethernet cable works too.`
    : 'Connect the player to your office Wi-Fi when the screen asks. An ethernet cable works too.'
  const body = `
    <h1>Your NeuroChiro TV player is on the way</h1>
    <p>Hi ${escapeHtml(firstName(row))},</p>
    <p>Your player box${row.screens === 1 ? ' has' : 'es have'} shipped to ${escapeHtml(row.practiceName || 'your office')}.</p>
    ${tracking}
    <p>When it arrives, setup takes about five minutes:</p>
    <ol>
      <li>Plug the player into a free HDMI port on the TV, and into power with the cable in the box.</li>
      <li>Turn the TV on and switch it to that HDMI input.</li>
      <li>${wifiStep}</li>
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
