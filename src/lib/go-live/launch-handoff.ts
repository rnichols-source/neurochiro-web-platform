/**
 * The hand-off block in the "is live" email. Member Onboarding watches drray@ for this email
 * and starts the 7 day welcome from it. Everything here is read from the saved listing.
 */

export const HANDOFF_MARKER = 'NEW_MEMBER_LIVE'

export type LaunchHandoff = {
  marker: typeof HANDOFF_MARKER
  doctorId: string
  doctorName: string
  clinicName: string
  city: string
  state: string
  country: string
  email: string
  profileUrl: string
  websiteUrl: string
  instagramHandle: string
  coOwners: string[]
  photoUrl: string
  bannerUrl: string
  galleryCount: number
  paidAt: string
  membership: string
  spotlightStatus: string
  onboardingCallStatus: string
  welcomeEmail: 'sent' | 'not sent'
  agreementLink: 'included' | 'not included' | 'unknown'
  receipt: 'included' | 'not included' | 'unknown'
  text: 'sent' | 'not sent'
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function instagramHandleOf(url: string): string {
  const match = url.trim().match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i)
  const handle = match ? match[1] : ''
  if (!handle || /^(p|reel|reels|explore|accounts|stories)$/i.test(handle)) return ''
  return `@${handle}`
}

function coOwnerNames(row: Record<string, unknown>): string[] {
  const owners = Array.isArray(row.co_owners) ? row.co_owners : []
  return owners
    .map((owner) => text((owner as Record<string, unknown> | null)?.name))
    .filter(Boolean)
}

export function launchHandoffFor(
  row: Record<string, unknown>,
  profileUrl: string,
  steps: { step: string; status: string; reason: string; detail?: Record<string, unknown> }[],
): LaunchHandoff {
  const welcome = steps.find((step) => step.step === 'welcome')
  const earlier = welcome?.status === 'skipped' && /already sent/i.test(welcome.reason)
  const welcomeSent = earlier || (welcome?.status === 'ok' && /Welcome email sent\./.test(welcome.reason))
  const textSent = welcome?.status === 'ok' && /Text sent\./.test(welcome.reason)
  const first = text(row.first_name)
  const last = text(row.last_name)
  return {
    marker: HANDOFF_MARKER,
    doctorId: text(row.id),
    doctorName: `Dr. ${[first, last].filter(Boolean).join(' ')}`.trim(),
    clinicName: text(row.clinic_name),
    city: text(row.city),
    state: text(row.state),
    country: text(row.country),
    email: text(row.email),
    profileUrl,
    websiteUrl: text(row.website_url),
    instagramHandle: instagramHandleOf(text(row.instagram_url)),
    coOwners: coOwnerNames(row),
    photoUrl: text(row.photo_url),
    bannerUrl: text(row.banner_url),
    galleryCount: Array.isArray(row.gallery_images) ? row.gallery_images.length : 0,
    paidAt: text(row.paid_at),
    membership: text(row.membership_tier),
    spotlightStatus: text(row.spotlight_status),
    onboardingCallStatus: text(row.onboarding_call_status),
    welcomeEmail: welcomeSent ? 'sent' : 'not sent',
    agreementLink: earlier ? 'unknown' : welcome?.detail?.agreementIncluded === true ? 'included' : 'not included',
    receipt: earlier ? 'unknown' : welcome?.detail?.receiptIncluded === true ? 'included' : 'not included',
    text: textSent ? 'sent' : 'not sent',
  }
}

/** Plain lines for the email, then the same data as JSON for a program to read. No dashes. */
export function handoffLines(handoff: LaunchHandoff): string[] {
  const place = [handoff.city, handoff.state].filter(Boolean).join(', ')
  return [
    `${HANDOFF_MARKER}: ${handoff.doctorName}${handoff.clinicName ? `, ${handoff.clinicName}` : ''}${place ? `, ${place}` : ''}`,
    `Profile: ${handoff.profileUrl}`,
    `Instagram on the listing: ${handoff.instagramHandle || 'none, find and confirm one before tagging'}`,
    `Co-owners: ${handoff.coOwners.length ? handoff.coOwners.join(', ') : 'none'}`,
    `Photos: ${handoff.photoUrl ? 'headshot saved' : 'no headshot'}, ${handoff.bannerUrl ? 'banner saved' : 'no banner'}, ${handoff.galleryCount} gallery photos`,
    `Welcome email ${handoff.welcomeEmail}, agreement link ${handoff.agreementLink}, receipt ${handoff.receipt}, text ${handoff.text}`,
    'Next: start the 7 day welcome for this member.',
  ]
}

export function handoffJson(handoff: LaunchHandoff): string {
  return JSON.stringify(handoff, null, 2)
}
