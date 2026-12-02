/**
 * NeuroChiro membership agreement, version 2026-12-02.
 *
 * Every new member signs this before paying. The text is the single source for
 * the signing page, the signed copy email, the PDF, and docs/membership-agreement.md.
 * Change the wording only together with AGREEMENT_VERSION, so every stored
 * signature still points at the exact words that person agreed to.
 *
 * House rules for this text: plain English, no em or en dashes, no cure claims,
 * neurochiro.co only, no other brand names.
 */

export const AGREEMENT_VERSION = '2026-12-02'
export const AGREEMENT_TITLE = 'NeuroChiro Membership Agreement'
export const COMMITMENT_MONTHS = 6
/** Real inbox. neurochiro.co has no mail server yet, so notices go here. */
export const AGREEMENT_NOTICE_EMAIL = 'support@neurochirodirectory.com'

export type AgreementSection = {
  heading: string
  paragraphs?: string[]
  bullets?: string[]
  after?: string[]
}

export const AGREEMENT_INTRO =
  'This agreement is between Aligned Ventures, LLC, a South Carolina limited liability company doing business as NeuroChiro ("NeuroChiro," "we," or "us"), and the doctor and practice named on the signature page ("you"). It starts on the date your first membership payment is charged (the "Start Date").'

export const AGREEMENT_SECTIONS: AgreementSection[] = [
  {
    heading: '1. What your membership includes',
    bullets: [
      'A directory profile on neurochiro.co that patients can find when they search near you.',
      'Patient matching and lead alerts when someone near you asks for a nervous system chiropractor.',
      'A doctor dashboard with your profile, leads, and practice tools.',
      'Member Discounts from NeuroChiro partners.',
      'An onboarding call with Dr. Ray.',
      'Chances to be featured, such as a Doctor Spotlight interview, a live interview on The Weekly Adjustment, and short clips made from them. NeuroChiro decides scheduling, where clips are posted, and when.',
    ],
    after: ['We may add, change, or improve features over time.'],
  },
  {
    heading: '2. Plan and price',
    paragraphs: [
      'Your plan and price are shown on the signature page. In the United States they are:',
    ],
    bullets: [
      `Monthly: $199 per month with a ${COMMITMENT_MONTHS}-month minimum commitment, then month to month.`,
      'Annual: $1,990 per year, paid up front for 12 months (about $400 less than paying monthly for a year).',
    ],
    after: [
      'Prices are in U.S. dollars unless the signature page shows another currency, and do not include tax. Founding member rates already in place are not changed by this agreement.',
    ],
  },
  {
    heading: '3. Commitment and automatic renewal',
    bullets: [
      `Monthly plan: you commit to ${COMMITMENT_MONTHS} monthly payments starting on the Start Date (the "Commitment Period"). After that, your membership renews every month until you cancel.`,
      'Annual plan: you pay for 12 months up front. It renews for another 12 months at the then current annual price unless you cancel before the renewal date. We email you a reminder at least 30 days before each annual renewal.',
      'You authorize NeuroChiro to charge your payment method on the Start Date and on every renewal date until your cancellation takes effect.',
    ],
  },
  {
    heading: '4. Cancellation',
    bullets: [
      `Monthly plan, after the Commitment Period: cancel any time from your billing page or by email. It takes effect at the end of the month you already paid for. To avoid the next charge, cancel before your next billing date.`,
      `Monthly plan, during the Commitment Period: you may give notice at any time. Your membership and monthly payments continue through the end of month ${COMMITMENT_MONTHS}, and then your membership ends. There is no other early cancellation fee.`,
      'Annual plan: cancel any time before your renewal date. It takes effect at the end of the year you already paid for.',
      'Failed payments: we will retry and let you know. If a payment is still unpaid 14 days later, we may hide your listing until it is paid. Payments owed for the Commitment Period stay owed.',
    ],
  },
  {
    heading: '5. Refunds',
    paragraphs: [
      'Payments are not refundable, including for partial months or unused time, with two exceptions: (a) if your application is not approved, you are not charged, or any charge is refunded in full; and (b) if NeuroChiro ends your membership without cause under Section 8, we refund the unused part of the period you paid for.',
    ],
  },
  {
    heading: '6. No guarantee of results',
    paragraphs: [
      'NeuroChiro is a directory and marketing platform. We do not promise any number of patients, leads, profile views, followers, or revenue. Results depend on your location, your profile, how quickly you respond, and local demand.',
    ],
  },
  {
    heading: '7. Your responsibilities',
    bullets: [
      'Keep an active chiropractic license in good standing everywhere you practice, and tell us within 10 days of any action against it by a licensing board.',
      'You alone are responsible for patient care, clinical decisions, records, and following the laws and board advertising rules that apply to you, including what your profile says.',
      'Keep your profile accurate and respond to patient inquiries promptly.',
      'Do not send protected health information through NeuroChiro. Clinical communication belongs in your own systems.',
      'You allow NeuroChiro to use your name, practice name, photos, video, and profile content to list and promote you and NeuroChiro while you are a member. Content already published may stay up after you leave unless you ask us in writing to remove specific items, which we will do within 30 days.',
    ],
  },
  {
    heading: '8. Removal and termination',
    paragraphs: [
      'NeuroChiro may suspend or remove your listing, or end your membership, for false or misleading information, professional misconduct, a lapsed or restricted license, patient safety concerns, misuse of the platform, or non-payment. In those cases no refund is owed. NeuroChiro may also end your membership for any other reason with 30 days written notice, and Section 5(b) applies.',
    ],
  },
  {
    heading: '9. Limits of liability',
    paragraphs: [
      'To the extent the law allows, NeuroChiro\'s total liability under this agreement is limited to the membership fees you paid in the 12 months before the claim, and neither party is liable for indirect, incidental, or consequential damages or lost profits. You agree to cover NeuroChiro for claims that come from the care you provide, your profile or advertising, or your breach of this agreement.',
    ],
  },
  {
    heading: '10. General terms',
    bullets: [
      'Governing law: South Carolina law governs this agreement. Any dispute goes to the state or federal courts in Greenville County, South Carolina, after both sides try in good faith for 30 days to resolve it.',
      'Changes: we may update this agreement with 30 days written notice. An update will not raise your price or lengthen your Commitment Period while it is running.',
      `Notices: by email, to you at the email on the signature page and to us at ${AGREEMENT_NOTICE_EMAIL}.`,
      'This is the whole agreement about your membership. If one part is found unenforceable, the rest still applies. Nothing here creates a partnership, employment, or agency relationship.',
    ],
  },
  {
    heading: '11. Electronic signature',
    paragraphs: [
      'By checking "I agree" and typing your name, you are signing this agreement electronically. Your electronic signature has the same effect as a handwritten one. You agree to receive this agreement, your signed copy, and notices electronically. A signed copy is emailed to you and to NeuroChiro.',
    ],
  },
]

export type AgreementPlan = 'monthly' | 'annual'

/** One line describing the plan on the signature page and the signed copy. */
export function planSummary(plan: AgreementPlan, priceLabel: string): string {
  const label = priceLabel.trim()
  if (plan === 'monthly') {
    return `Monthly${label ? `, ${label}` : ''}, ${COMMITMENT_MONTHS}-month minimum commitment, then month to month`
  }
  return `Annual${label ? `, ${label}` : ''}, 12 months paid up front, renews yearly`
}

/** The exact words a member agrees to, as plain text. Hashed and stored with every signature. */
export function agreementPlainText(): string {
  const lines: string[] = [`${AGREEMENT_TITLE}`, `Version ${AGREEMENT_VERSION}`, '', AGREEMENT_INTRO, '']
  for (const section of AGREEMENT_SECTIONS) {
    lines.push(section.heading)
    for (const p of section.paragraphs || []) lines.push(p)
    for (const b of section.bullets || []) lines.push(`- ${b}`)
    for (const a of section.after || []) lines.push(a)
    lines.push('')
  }
  return lines.join('\n').trim() + '\n'
}

/** Commitment end: Start Date plus six calendar months. A 31st start ends on the last day of the month. */
export function commitmentEndDate(start: Date, months: number = COMMITMENT_MONTHS): Date {
  const y = start.getUTCFullYear()
  const m = start.getUTCMonth() + months
  const d = start.getUTCDate()
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m, Math.min(d, lastDay), start.getUTCHours(), start.getUTCMinutes(), start.getUTCSeconds()))
}

export function hasDash(text: string): boolean {
  return /[\u2013\u2014]/.test(text)
}
