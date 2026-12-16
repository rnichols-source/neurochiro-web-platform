/**
 * NeuroChiro Pro membership agreement, version 2026-12-03.
 *
 * Built from the original Pro Membership Agreement PDF, with the 6-month
 * monthly commitment and electronic signature terms added. This file is the
 * single source for the signing page, the signed copy email, the signed PDF,
 * and docs/membership-agreement.md. Change the wording only together with
 * AGREEMENT_VERSION, so every stored signature still points at the exact
 * words that person agreed to.
 *
 * House rules: plain English, no em or en dashes, no cure claims,
 * neurochiro.co only, no other brand names.
 */

import {
  ARCHIVED_AGREEMENT_VERSION_2026_12_02C,
  AGREEMENT_INTRO_2026_12_02C,
  AGREEMENT_SECTIONS_2026_12_02C,
  agreementPlainText20261202c,
} from './text-2026-12-02c.ts'
import {
  ARCHIVED_AGREEMENT_VERSION_2026_12_03,
  AGREEMENT_INTRO_2026_12_03,
  AGREEMENT_SECTIONS_2026_12_03,
  agreementPlainText20261203,
} from './text-2026-12-03.ts'


export const AGREEMENT_VERSION = '2026-12-16'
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
  'This Membership Agreement (the "Agreement") is between Aligned Ventures, LLC, a South Carolina limited liability company doing business as NeuroChiro ("NeuroChiro," "we," or "us"), and the doctor and practice named on the signature page ("you"). By signing, you confirm that you have read, understand, and agree to every term below. This Agreement takes effect on the Start Date. Your level is Member, Growth, or Done For You, as named on the signature page.'

export const AGREEMENT_SECTIONS: AgreementSection[] = [
  {
    heading: 'Key terms at a glance',
    bullets: [
      'Levels: Member is $99/mo or $990/yr. Growth is $249/mo or $2,490/yr. Done For You is $499/mo or $4,990/yr. Annual is two months free, paid up front for 12 months. Monthly has a 6-month minimum commitment, then month to month. The signature page names your level and price.',
      'You are charged on your Start Date and again on every Renewal Date until your cancellation takes effect.',
      'Monthly members commit to 6 monthly payments. After that, the plan is month to month. Annual members pay for 12 months up front and may cancel before renewal.',
      'No refunds or partial refunds are given for unused time, except in the situations described in Section 9.',
      'Every level includes onboarding videos, a Spotlight interview, The Weekly Adjustment Live, and weekly promotion for 12 months. Member Spotlight clips are posted on NeuroChiro accounts. You do not get those clip files. Growth adds a content pack in your Google Drive, 8 graphics a month, and a brand kit. Done For You adds posting for you, 3 clips a month from you, and one monthly content calendar for you to approve (Sections 4, 5, and 6).',
      'NeuroChiro does not guarantee any number of clips, leads, views, patients, or revenue.',
    ],
    after: [
      'This summary is for convenience only. If anything in this summary differs from the full terms below, the full terms control.',
    ],
  },
  {
    heading: '1. Definitions',
    bullets: [
      'Start Date: the date your first payment is successfully charged. This Agreement takes effect on the Start Date.',
      'Billing Period: one month (Monthly plan) or one year (Annual plan), beginning on the Start Date or the most recent Renewal Date.',
      'Renewal Date: the day your next Billing Period begins and your next payment is charged: the same calendar day each month (Monthly) or each year (Annual). If that day does not exist in a given month (for example, the 31st), the Renewal Date is the last day of that month.',
      `Commitment Period: for the Monthly plan, the first ${COMMITMENT_MONTHS} Billing Periods starting on the Start Date.`,
      'Business Day: Monday through Friday, excluding U.S. federal holidays.',
      `Written notice: an email sent to the address on the signature page (for you) or to ${AGREEMENT_NOTICE_EMAIL} (for us). See Section 13.`,
    ],
  },
  {
    heading: '2. Membership and billing',
    bullets: [
      'All prices are in U.S. dollars unless the signature page shows another currency, and do not include any applicable sales tax.',
      `Monthly plan: the monthly price for your level, with a ${COMMITMENT_MONTHS}-month minimum commitment, then month to month. Member $99, Growth $249, Done For You $499.`,
      'Annual plan: the annual price for your level, paid up front for 12 months, which is two months free. Member $990, Growth $2,490, Done For You $4,990.',
      'Payments are charged automatically to the payment method you provide. You authorize NeuroChiro to charge that payment method on your Start Date and on every Renewal Date until your cancellation takes effect.',
      'Your membership renews automatically for another Billing Period of the same length unless you cancel as described in Section 8.',
      'Annual members will receive an email reminder at least 30 days before each Renewal Date.',
      'Founding or promotional rate: a founding or promotional rate applies only if NeuroChiro has entered it in the Founding / Promo Rate field on the signature page. If that field is blank, standard rates apply. A founding or promotional rate stays in place for as long as your membership remains continuously active, meaning it has not been cancelled and has not been suspended for non-payment. Founding member rates already in place are not changed by this Agreement.',
      'Failed payments: if a charge fails, we will retry it and notify you by email. If the balance is still unpaid 14 days after the failed charge, your account will be suspended and your listing may be hidden until the balance is paid. A suspension for non-payment ends any founding or promotional rate. Payments owed for the Commitment Period stay owed.',
      'Switching plans: you may switch between Monthly and Annual by written notice. The switch takes effect on your next Renewal Date, and you will be charged the new plan\'s rate at that time. Switching to Annual during the Commitment Period is allowed. Switching from Annual to Monthly takes effect at the end of the year you already paid for.',
      'Price changes: we may change standard membership rates with at least 30 days\' written notice. A new rate applies starting on your first Renewal Date after the notice period ends. A price increase will not apply during your Commitment Period. Locked founding or promotional rates are not affected while your membership remains continuously active.',
    ],
  },
  {
    heading: '3. What is included',
    paragraphs: ['Every level includes:'],
    bullets: [
      'Your page on neurochiro.co, visible to patients searching your area.',
      'Patient matching with text and email lead alerts.',
      'The member portal, with analytics, patient leads, and practice tools, including the care plan generator and patient workshop kits as they exist today.',
      'Partner perks, and the NeuroChiro Verified badge when it is available.',
      'Onboarding through eight short onboarding videos in your portal (Section 4).',
      'One NeuroChiro Spotlight interview and The Weekly Adjustment Live (Section 4).',
      'Dr. Ray promotes you on 4 platforms every week for 12 months. Your Spotlight is cut and posted on NeuroChiro accounts with NeuroChiro branding. Member does not include the clip files (Section 5).',
      'Practice Growth Report and the Inside NeuroChiro email.',
      'One free featured job post a year on Member, three a year on Growth, and unlimited job posts on Done For You.',
      `Platform support by email at ${AGREEMENT_NOTICE_EMAIL}.`,
    ],
    after: [
      'Growth also includes 8 branded graphics and captions a month in your name, a Spotlight content pack in your Google Drive, priority patient matching, NeuroChiro TV Basic, a monthly Growth Lab group call with Dr. Ray, and a monthly feature plus a story and city Highlight.',
      'Done For You also includes everything in Growth, daily posting of about 30 posts a month on Instagram, Facebook, TikTok, and YouTube Shorts, weekly Google Business Profile posts, NeuroChiro TV Custom, a monthly results report, Featured Doctor of your city, and your Spotlight content pack posted for you.',
      'We may add, change, or improve features over time. We will not remove your page on neurochiro.co during a paid Billing Period except as described in Section 9.',
    ],
  },
  {
    heading: '4. Onboarding videos and interviews',
    bullets: [
      'Onboarding videos: eight short videos in your portal that walk you through everything. You agree to watch them after your Start Date. When you finish the videos, you automatically receive booking links for your two interviews, the Spotlight interview and the Weekly Adjustment Instagram Live, by email and text.',
      'Spotlight interview: one recorded NeuroChiro Spotlight interview with Dr. Ray.',
      'Instagram Live interview: one live interview broadcast on Dr. Ray\'s Instagram account (@dr.raymondnichols), as part of The Weekly Adjustment. The live broadcast may also be recorded.',
      'Both interviews must be completed within 90 days of your Start Date. Interviews not completed within 90 days because of scheduling on your side expire and are not refunded or carried over.',
      'Missed interviews: if you miss a scheduled interview or cancel with less than 24 hours of notice, we will reschedule it one time. If you miss the rescheduled interview, that interview is forfeited and no refund is owed.',
    ],
    after: [
      'Your page on neurochiro.co goes live once your first payment is charged and your profile is complete. Promotion (Section 5) begins only after your interviews are recorded. Your billing is not paused, delayed, or reduced while your onboarding videos or interviews are pending.',
    ],
  },
  {
    heading: '5. Promotional clip content',
    bullets: [
      'What we make: we edit your Spotlight interview and Weekly Adjustment interview into short clips. The exact number depends on the interviews and is not guaranteed.',
      'Member: clips are posted on NeuroChiro accounts with NeuroChiro branding, as part of the weekly promotion. You do not receive the clip files.',
      'Growth: you also receive a Spotlight content pack in your Google Drive: clips with captions, quote graphics, a carousel, and story posts, ready for you to post. You may use them to promote your practice. You may not sell or license them, or edit them in a way that misrepresents what was said.',
      'Done For You: we post that content pack to your accounts, plus reels from footage you send.',
      'How long: promotion runs for up to 12 months, starting after both interviews are recorded, and only while your membership is active.',
      'Ownership: NeuroChiro owns the interview recordings and clips. The permission to use them in the bullet above is a non-exclusive, royalty-free license granted to you.',
    ],
    after: [
      'If you cancel, clips not yet posted are removed from the schedule. A Growth content pack already shared in Google Drive stays yours to use as described above. Download it before cancellation takes effect, because Drive access may end then.',
    ],
  },
  {
    heading: '6. Member responsibilities',
    paragraphs: ['You agree to:'],
    bullets: [
      'Hold a valid, active chiropractic license in every state where you practice, and notify us in writing within 10 days of any suspension, revocation, probation, or other disciplinary action by a licensing board.',
      'Complete your page on neurochiro.co (photo, bio, specialties, hours, and contact information) within 14 days of your Start Date.',
      'Growth: send the brand kit we ask for once (logo, colors, fonts if you have them, 5 to 10 photos you have permission to use, your social handle, practice name, website, city, and voice notes). We use it to make the 8 graphics a month in your name.',
      'Done For You: send 3 clips a month from you. You approve one monthly content calendar, and then we post. If the clips or the approval do not arrive, that month\'s videos and posts may be reduced.',
      'Keep your profile accurate and up to date, and make sure every claim in it complies with your state board\'s advertising rules. You are solely responsible for the content and claims in your profile, and for patient care, clinical decisions, records, and following the laws that apply to you.',
      'Respond to patient inquiries received through the platform within 2 Business Days.',
      'Not submit protected health information (PHI) through the platform. Lead and inquiry tools are for initial contact only. All clinical communication must take place in your own HIPAA-compliant systems.',
    ],
  },
  {
    heading: '7. Use of your name and likeness',
    bullets: [
      'During your membership, you grant NeuroChiro a non-exclusive, royalty-free license to use your name, clinic name, photos, video, logo, and profile content on neurochiro.co and to promote you and NeuroChiro on our website, social media channels, email, and marketing materials.',
      'After your cancellation takes effect, we will not create or post any new content featuring you, and any clips still scheduled are cancelled (Section 5). Content already published during your membership, including your Spotlight interview, Instagram Live, and posted clips, may remain published unless you ask us in writing to remove specific items. We will remove the items you identify within 30 days of your request.',
      'You confirm that you own, or have permission to use, everything you provide to us.',
    ],
  },
  {
    heading: '8. Cancellation',
    bullets: [
      `How to cancel: email ${AGREEMENT_NOTICE_EMAIL}, reply to any NeuroChiro email, or use your billing page after the Commitment Period (Monthly) or before renewal (Annual). Your request must clearly state that you want to cancel.`,
      'We will confirm your cancellation by email within 2 Business Days. If you do not receive a confirmation, email us again. Your cancellation is not complete until you receive our confirmation.',
      'To avoid being charged for the next Billing Period (once you are eligible to end your membership), your cancellation request must be received at least 24 hours before your next Renewal Date. Requests received later take effect at the end of the following Billing Period.',
      `Monthly plan, during the Commitment Period: you may give notice at any time. Your membership and monthly payments continue through the end of month ${COMMITMENT_MONTHS}, and then your membership ends. There is no other early cancellation fee.`,
      'Monthly plan, after the Commitment Period: you may cancel any time. Cancellation takes effect at the end of your current Billing Period. No refunds or partial refunds are given for unused days.',
      'Annual plan: you may cancel any time before your renewal date. Cancellation takes effect at the end of your current annual Billing Period. No refunds or partial refunds are given for unused months.',
      'Your full access continues until your cancellation takes effect. At that time, your page on neurochiro.co is removed and your portal access ends.',
      'We will keep your profile data for at least 12 months after your cancellation takes effect. If you rejoin within that time, your profile can be reactivated.',
    ],
    after: [
      'Founding member or promotional pricing is permanently forfeited when your cancellation takes effect. If you rejoin, you will pay the standard rate in effect on the date you rejoin.',
    ],
  },
  {
    heading: '9. Platform standards, suspension and termination',
    paragraphs: ['NeuroChiro may suspend or remove your listing, or end your membership, if:'],
    bullets: [
      'Your profile contains false, misleading, or inaccurate information and you do not correct it within 7 days of our written notice.',
      'You violate professional or ethical standards of chiropractic practice or your state\'s advertising rules.',
      'Your license lapses, or you are placed on probation, suspended, or revoked by a licensing board.',
      'We receive three or more verified patient complaints about you through the platform within any 90-day period.',
      'You do not respond to any patient inquiry received through the platform for 60 or more consecutive days.',
      'Your account has an unpaid balance as described in Section 2.',
      'You misuse the platform or we have a patient safety concern.',
    ],
    after: [
      'If we suspend or remove you for any reason listed above, no refund is owed. If we end your membership for any other reason, we will refund the unused portion of your current Billing Period, prorated by day. This is the only situation in which a partial refund is given. (If your application is not approved, you are not charged, or any charge is refunded in full.)',
    ],
  },
  {
    heading: '10. No guarantees',
    paragraphs: [
      'NeuroChiro is a community and networking platform, provided "as is." We do not guarantee any specific number of clips, posts, patient leads, profile views, followers, engagement, new patients, or revenue. Results vary based on location, profile completeness, how quickly you respond, and market demand. NeuroChiro does not provide, supervise, or control any clinical care and is not responsible for clinical outcomes, patient disputes, or malpractice claims related to care provided by doctors.',
    ],
  },
  {
    heading: '11. Limitation of liability',
    paragraphs: [
      'To the maximum extent permitted by law, NeuroChiro\'s total liability arising out of or relating to this Agreement will not exceed the total membership fees you paid in the 12 months before the event giving rise to the claim. Neither party will be liable to the other for indirect, incidental, special, or consequential damages, or for lost profits, even if advised of the possibility of such damages.',
    ],
  },
  {
    heading: '12. Indemnification',
    paragraphs: [
      'You agree to indemnify, defend, and hold harmless NeuroChiro, Aligned Ventures, LLC, and their owners, employees, and contractors from any claims, damages, losses, and expenses (including reasonable attorneys\' fees) arising from: (a) care or services you provide to patients; (b) the content of your profile and any advertising claims you make; or (c) your violation of this Agreement or any applicable law or regulation.',
    ],
  },
  {
    heading: '13. Notices',
    paragraphs: [
      `All notices under this Agreement must be in writing and sent by email: to you, at the email address on the signature page; to NeuroChiro, at ${AGREEMENT_NOTICE_EMAIL}. A notice is considered received on the day it is sent, unless it is sent after 5:00 p.m. Eastern Time or on a day that is not a Business Day, in which case it is considered received on the next Business Day. You are responsible for keeping your email address current by notifying us in writing of any change.`,
    ],
  },
  {
    heading: '14. General terms',
    bullets: [
      'Changes to this Agreement. We may update this Agreement by giving at least 30 days\' written notice. An update will not raise your price or lengthen your Commitment Period while it is running. If you do not agree to the update, you may cancel before it takes effect, and Section 8 will apply (including the Commitment Period, if it is still running). If you do not cancel, the updated terms apply to you starting on their effective date.',
      'Relationship. This is a flat membership subscription. Nothing in this Agreement creates a partnership, employment, or agency relationship. NeuroChiro does not charge or pay any per-patient or per-referral fee.',
      'Governing law and disputes. This Agreement is governed by the laws of the State of South Carolina. Before filing any claim, both parties agree to try in good faith to resolve the dispute for 30 days after written notice of the dispute. Any unresolved dispute must be brought in the state or federal courts located in Greenville County, South Carolina.',
      'Electronic signatures. A typed or electronic signature on this Agreement has the same legal effect as a handwritten signature. See Section 15.',
      'Entire agreement and severability. This Agreement is the entire agreement between the parties regarding your membership and replaces any prior discussions or promises. If any provision is found unenforceable, the rest of the Agreement remains in effect.',
    ],
  },
  {
    heading: '15. Electronic signature and consent',
    paragraphs: [
      'By checking "I agree," checking "I consent to sign electronically," and typing your name (and, if you choose, drawing your signature), you are signing this Agreement electronically under the U.S. Electronic Signatures in Global and National Commerce Act (ESIGN) and the Uniform Electronic Transactions Act (UETA). Your electronic signature has the same legal effect as a handwritten signature.',
      'When you accept. You accept this Agreement when you pay for your membership, because checkout links to it, and you confirm your acceptance by signing the form we email you after payment. If you sign after your first payment, this Agreement still applies from your Start Date, and the Commitment Period still counts from your Start Date, not from the day you sign.',
      'You agree to receive this Agreement, your signed copy, and notices electronically. A signed copy, including a certificate of completion with the date and time, your IP address, your browser, the agreement version, and a SHA-256 hash of the signed record, is emailed to you and to NeuroChiro and is stored in our records.',
      'If you do not want to sign electronically, do not complete the form. You may instead email us at the address in Section 13 to ask about signing on paper.',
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
  return `Annual${label ? `, ${label}` : ''}, 12 months paid up front, two months free, renews yearly`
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

/** Every wording this codebase can still rebuild for a stored signature. */
export const KNOWN_AGREEMENT_VERSIONS = [ARCHIVED_AGREEMENT_VERSION_2026_12_02C, ARCHIVED_AGREEMENT_VERSION_2026_12_03, AGREEMENT_VERSION] as const

export function agreementIntroForVersion(version: string): string {
  if (version === AGREEMENT_VERSION) return AGREEMENT_INTRO
  if (version === ARCHIVED_AGREEMENT_VERSION_2026_12_03) return AGREEMENT_INTRO_2026_12_03
  if (version === ARCHIVED_AGREEMENT_VERSION_2026_12_02C) return AGREEMENT_INTRO_2026_12_02C
  throw new Error(`No archived agreement text for version ${version}`)
}

export function agreementSectionsForVersion(version: string): AgreementSection[] {
  if (version === AGREEMENT_VERSION) return AGREEMENT_SECTIONS
  if (version === ARCHIVED_AGREEMENT_VERSION_2026_12_03) return AGREEMENT_SECTIONS_2026_12_03
  if (version === ARCHIVED_AGREEMENT_VERSION_2026_12_02C) return AGREEMENT_SECTIONS_2026_12_02C
  throw new Error(`No archived agreement text for version ${version}`)
}

/** Plain text for a stored signature version. Unknown versions return null so a copy is not rebuilt from the wrong words. */
export function agreementPlainTextForVersion(version: string): string | null {
  if (version === ARCHIVED_AGREEMENT_VERSION_2026_12_02C) return agreementPlainText20261202c()
  if (version === ARCHIVED_AGREEMENT_VERSION_2026_12_03) return agreementPlainText20261203()
  if (version === AGREEMENT_VERSION) return agreementPlainText()
  return null
}
