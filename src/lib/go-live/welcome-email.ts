import { escapeHtml } from '../students/html.ts'
import { canonicalizeSigningUrl } from '../membership-agreement/tokens.ts'
import { ONBOARDING_VIDEOS_URL } from '../onboarding-videos/config.ts'
import { receiptSentence, type ReceiptDetails } from './receipt.ts'
import { plainList, type WelcomeProfile } from './welcome-profile.ts'

export const GO_LIVE_WELCOME_SUBJECT_PREFIX = 'Your NeuroChiro profile is live'

const RESET_PAGE = 'https://neurochiro.co/reset-password'
const LOGIN_URL_WWW = 'https://www.neurochiro.co/login?next=%2Fdoctor%2Fwelcome-videos'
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
  /** Paid invoice facts: amount, plan, invoice number, renewal. Adds one line under the receipt link. */
  receipt?: ReceiptDetails | null
  /** What the profile build saved. Personalizes the "I built your listing" paragraph. */
  profile?: WelcomeProfile | null
  /** Adds the first-week section. Only turn it on while Member Onboarding is covering that week. */
  firstWeek?: boolean
  /** Member, Growth, or Done For You. Omitted keeps the original letter. */
  plan?: 'member' | 'growth' | 'done_for_you' | null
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
  // The welcome should not include any Calendly booking link. Interview links go out after the videos.
  return /https:\/\/calendly\.com\//i.test(html)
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
  const name = firstName.trim() || lastName.trim()
  if (!name) return GO_LIVE_WELCOME_SUBJECT_PREFIX
  return `${GO_LIVE_WELCOME_SUBJECT_PREFIX}, Dr. ${name}`
}

function introParagraph(input: GoLiveWelcomeInput, profileHref: string, coOwners: string[]): string {
  const practice = input.practiceName.trim()
  const listing = practice ? `your ${escapeHtml(practice)} listing is live` : 'your listing is live'
  const place = input.city.trim()
  const people = plainList(['you', ...coOwners.map((name) => escapeHtml(name))])
  const where = place ? `families around ${escapeHtml(place)} can find ${people}` : `families can find ${people}`
  return `Welcome to NeuroChiro! Your membership is active and ${listing}, so ${where}: <a href="${profileHref}">${profileHref}</a>`
}

function builtParagraph(profile: WelcomeProfile | null | undefined): string {
  if (!profile) return 'Take a look at your listing, and if anything needs changing, just reply here.'
  const source = profile.fromWebsite ? 'your website' : 'the details you gave us'
  const built = profile.built.length ? `I built the listing from ${source}: ${escapeHtml(plainList(profile.built))}. ` : ''
  const look = 'Take a look, and if anything needs changing, just reply here.'
  const checks = profile.checks.length
    ? ` ${profile.checks.length === 1 ? 'One thing to check' : 'A few things to check'}: ${profile.checks.map((line) => escapeHtml(line)).join(' ')}`
    : ''
  return `${built}${look}${checks}`
}

/** Only a Stripe hosted invoice or receipt link is allowed in the welcome email. */
export function safeReceiptUrl(value: string | undefined): string {
  const url = (value || '').trim()
  if (/^https:\/\/invoice\.stripe\.com\/\S+$/i.test(url)) return url
  if (/^https:\/\/pay\.stripe\.com\/receipts\/\S+$/i.test(url)) return url
  return ''
}

export function goLiveWelcomeEmail(input: GoLiveWelcomeInput): GoLiveWelcome {
  const profile = safeProfileUrl(input.profileUrl)
  const email = input.to.trim()
  const reset = `${RESET_PAGE}?email=${encodeURIComponent(email)}&next=${encodeURIComponent('/doctor/welcome-videos')}`
  const resetHref = escapeHtml(reset)
  const profileHref = escapeHtml(profile)
  const hello = greeting(input.firstName, input.lastName)
  const coOwners = input.profile?.coOwners || []
  const joinNote = coOwners.length ? `, and ${escapeHtml(plainList(coOwners))} ${coOwners.length === 1 ? 'is' : 'are'} welcome to watch them too` : ''
  const section = (title: string, body: string) => `\n<p><strong>${title}</strong><br>${body}</p>`
  const agreementUrl = canonicalizeSigningUrl(input.agreementUrl)
  const agreementBlock = agreementUrl
    ? section(
      'SIGN YOUR MEMBERSHIP AGREEMENT (2 MINUTES)',
      `Your details are already filled in. Just add your initials, type or draw your signature, and hit submit. You'll get a signed copy by email: <a href="${escapeHtml(agreementUrl)}">${escapeHtml(agreementUrl)}</a>`,
    )
    : ''
  const loginBlock = section(
    'LOGGING IN',
    `To get into the doctor portal, use ${escapeHtml(email)} at <a href="${LOGIN_URL_WWW}">${LOGIN_URL_WWW}</a>. If you still need to set a password, go to <a href="${resetHref}">${resetHref}</a>, click "Didn't get the code? Resend it," and enter the 8-digit code that comes to that email from ${CODE_FROM}. It expires in 15 minutes.`,
  )
  const levelBlock = input.plan === 'growth'
    ? section(
      'YOUR GROWTH BRAND KIT',
      'Reply with your logo, brand colors, photos you have permission to use, your social handle, practice name, website, city, and a few notes on how you like to sound. We use that once to make 8 graphics and captions a month in your name, and your Spotlight content pack goes in your Google Drive.',
    )
    : input.plan === 'done_for_you'
      ? section(
        'DONE FOR YOU',
        'You approve one content calendar each month, then we post. The agreement asks for 3 clips a month from you. We post about 30 times a month and send a monthly results report.',
      )
      : input.plan === 'member'
        ? section(
          'YOUR LEVEL: MEMBER',
          'Dr. Ray promotes you on 4 platforms every week for 12 months. Your Spotlight clips are posted on NeuroChiro accounts. You do not get the clip files. Patient matching includes text and email alerts.',
        )
        : ''
  const videosBlock = section(
    'WATCH YOUR ONBOARDING VIDEOS',
    `Your next step is eight short videos, about 9 minutes in all, that walk you through everything${joinNote}. When you finish, you automatically get both interview booking links by email and text, so you can grab your spots for the NeuroChiro Spotlight interview and the Weekly Adjustment Instagram Live: <a href="${ONBOARDING_VIDEOS_URL}">${ONBOARDING_VIDEOS_URL}</a>`,
  )
  const firstWeekBlock = input.firstWeek
    ? section(
      'YOUR FIRST WEEK',
      `Over your first week I'll be introducing you to our community on the NeuroChiro Instagram, @neurochirodirectory, with Stories, a feed post, and a spot on your state highlight. Follow along so you see it go up. Afterward I'll send you everything we posted, plus a caption you can use to reshare it.`,
    )
    : ''
  const receiptUrl = safeReceiptUrl(input.receipt?.url || input.receiptUrl)
  const receiptLine = input.receipt ? receiptSentence(input.receipt) : ''
  const receiptBlock = receiptUrl
    ? section(
      'YOUR RECEIPT',
      `Here's your receipt for your records: <a href="${escapeHtml(receiptUrl)}">${escapeHtml(receiptUrl)}</a>.${receiptLine ? ` ${escapeHtml(receiptLine)}` : ''}`,
    )
    : ''
  const html = `
<p>${hello}</p>
<p>${introParagraph(input, profileHref, coOwners)}</p>
<p>${builtParagraph(input.profile)}</p>${agreementBlock}${loginBlock}${levelBlock}${videosBlock}${firstWeekBlock}${receiptBlock}
<p>Talk soon,<br>Dr. Ray</p>
`.trim()
  return {
    to: email,
    subject: subjectFor(input.lastName, input.firstName),
    html,
    replyTo: WELCOME_REPLY_TO,
  }
}
