import { escapeHtml } from '../students/html.ts'
import { canonicalizeSigningUrl } from '../membership-agreement/tokens.ts'
import { ONBOARDING_CALL_URL } from '../applications/emails.ts'

export const GO_LIVE_WELCOME_SUBJECT_PREFIX = 'Welcome to NeuroChiro'

const RESET_PAGE = 'https://neurochiro.co/reset-password'
const LOGIN_URL = 'https://neurochiro.co/login'
const CODE_FROM = 'support@neurochirodirectory.com'

export type GoLiveWelcomeInput = {
  to: string
  firstName: string
  lastName: string
  practiceName: string
  city: string
  /** County or other area. Empty means the city line says "across the area". */
  area: string
  profileUrl: string
  /** When the membership checkout happened. */
  at: Date
  /** Personal link to sign the membership agreement. Adds a short section only when given. */
  agreementUrl?: string
  /** Hosted Stripe invoice or receipt page. Adds a short section only when given. */
  receiptUrl?: string
}

export const WELCOME_REPLY_TO = 'drray@neurochirodirectory.com'

export type GoLiveWelcome = { to: string; subject: string; html: string; replyTo: string }

export function welcomeInputFromListing(row: {
  email?: unknown
  first_name?: unknown
  last_name?: unknown
  clinic_name?: unknown
  city?: unknown
  county?: unknown
  paid_at?: unknown
}, profileUrl: string): GoLiveWelcomeInput {
  const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''
  const paidAt = text(row.paid_at)
  const at = paidAt ? new Date(paidAt) : new Date()
  return {
    to: text(row.email),
    firstName: text(row.first_name),
    lastName: text(row.last_name),
    practiceName: text(row.clinic_name),
    city: text(row.city),
    area: text(row.county),
    profileUrl,
    at: Number.isNaN(at.getTime()) ? new Date() : at,
  }
}

export function welcomeDayPart(at: Date): 'today' | 'tonight' {
  const hour = Number(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(at))
  return hour >= 17 ? 'tonight' : 'today'
}

export function welcomeHasOtherBookingLink(html: string): boolean {
  const found = html.match(/https:\/\/calendly\.com\/[^\s"'<>]+/gi) || []
  return found.some((url) => {
    const clean = url.replace(/[.,)]+$/, '')
    return !clean.startsWith(ONBOARDING_CALL_URL)
  })
}

function safeProfileUrl(value: string): string {
  const fallback = 'https://neurochiro.co/directory'
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.hostname !== 'neurochiro.co') return fallback
    if (url.pathname !== '/directory' && !url.pathname.startsWith('/directory/')) return fallback
    return `https://neurochiro.co${url.pathname.replace(/\/$/, '') || '/directory'}`
  } catch {
    return fallback
  }
}

function greeting(firstName: string, lastName: string): string {
  const first = firstName.trim()
  const last = lastName.trim()
  if (first) return `Hi Dr. ${escapeHtml(first)},`
  if (last) return `Hi Dr. ${escapeHtml(last)},`
  return 'Hi,'
}

function subjectFor(lastName: string, firstName: string): string {
  const name = lastName.trim() || firstName.trim()
  if (!name) return GO_LIVE_WELCOME_SUBJECT_PREFIX
  return `${GO_LIVE_WELCOME_SUBJECT_PREFIX}, Dr. ${name}`
}

function locationSentence(practice: string, city: string, area: string): string {
  const name = escapeHtml(practice.trim() || 'your practice')
  const place = city.trim()
  if (!place) return `I'm excited to start putting ${name} in front of more families.`
  const region = area.trim() ? escapeHtml(area.trim()) : 'the area'
  return `I'm excited to start putting ${name} in front of more families in ${escapeHtml(place)} and across ${region}.`
}


/** Only a Stripe hosted invoice or receipt link is allowed in the welcome email. */
export function safeReceiptUrl(value: string | undefined): string {
  const url = (value || '').trim()
  if (/^https:\/\/invoice\.stripe\.com\/\S+$/i.test(url)) return url
  if (/^https:\/\/pay\.stripe\.com\/receipts\/\S+$/i.test(url)) return url
  return ''
}

export function goLiveWelcomeEmail(input: GoLiveWelcomeInput): GoLiveWelcome {
  const when = welcomeDayPart(input.at)
  const profile = safeProfileUrl(input.profileUrl)
  const email = input.to.trim()
  const reset = `${RESET_PAGE}?email=${encodeURIComponent(email)}`
  const resetHref = escapeHtml(reset)
  const profileHref = escapeHtml(profile)
  const hello = greeting(input.firstName, input.lastName)
  const agreementUrl = canonicalizeSigningUrl(input.agreementUrl)
  const agreementBlock = agreementUrl
    ? `\n<p><strong>Sign your membership agreement (2 minutes)</strong><br>Your details are already filled in. Check them, initial, and sign. A signed copy is emailed to you.<br><a href="${escapeHtml(agreementUrl)}">${escapeHtml(agreementUrl)}</a></p>`
    : ''
  const receiptUrl = safeReceiptUrl(input.receiptUrl)
  const receiptBlock = receiptUrl
    ? `\n<p><strong>Your receipt</strong><br><a href="${escapeHtml(receiptUrl)}">Here's your receipt for your records</a>.</p>`
    : ''
  const html = `
<p>${hello}</p>
<p>Welcome to NeuroChiro! I saw your membership come through ${when}, and ${locationSentence(input.practiceName, input.city, input.area)}</p>
<p>Your directory profile is live here: <a href="${profileHref}">${profileHref}</a></p>
<p>To get into your doctor portal, here's how to set your password:</p>
<ol>
<li>Go to <a href="${resetHref}">${resetHref}</a></li>
<li>On that page, click "Didn't get the code? Resend it". You'll get an 8-digit code at this email, sent from ${CODE_FROM}. It expires in 15 minutes.</li>
<li>Enter the code and set your password.</li>
<li>Then log in at <a href="${LOGIN_URL}">${LOGIN_URL}</a></li>
</ol>${agreementBlock}${receiptBlock}
<p>When you have a minute, book a short onboarding call with me here: <a href="${ONBOARDING_CALL_URL}">${ONBOARDING_CALL_URL}</a></p>
<p>On that call, we'll dial in anything on your profile you'd like changed, and we'll also schedule your NeuroChiro Spotlight interview and Weekly Adjustment Instagram Live. The Spotlight is a relaxed 20 to 30 minute conversation. The full episode goes on YouTube and the NeuroChiro Spotlight podcast, and clips get shared on Instagram, TikTok, and YouTube.</p>
<p>Excited to have you on board!</p>
<p>Talk soon,<br>Dr. Ray</p>
`.trim()
  return {
    to: email,
    subject: subjectFor(input.lastName, input.firstName),
    html,
    replyTo: WELCOME_REPLY_TO,
  }
}
