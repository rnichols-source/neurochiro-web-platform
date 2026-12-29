import { wrapEmail } from '../email-template.ts'
import { escapeHtml } from './info-request.ts'
import { MONTHLY_EMAIL_SEND_LOCKED } from './member-flow.ts'

export type MonthlyEmailPartner = {
  name: string
  slug: string
  perkTitle: string | null
  headline: string | null
  body: string | null
}

export type MonthlyEmailEvent = {
  title: string
  whenLabel: string
  kindLabel: string
  href: string
}

export type MonthlyEmailDraft = {
  subject: string
  previewText: string
  communityNews: string
  spotlight: string
  seminarsNote: string
  partner: MonthlyEmailPartner | null
  events: MonthlyEmailEvent[]
  replays: MonthlyEmailEvent[]
}

export const MONTHLY_EMAIL_PLACEHOLDER: MonthlyEmailDraft = {
  subject: 'This month at NeuroChiro',
  previewText: 'Partner perk, upcoming events, and notes from the community.',
  communityNews: 'Add a short community note here. Leave this blank to hide the section.',
  spotlight: 'Add a member spotlight here when you have one ready. Do not invent a story.',
  seminarsNote: 'Add seminar dates here when they are confirmed.',
  partner: null,
  events: [],
  replays: [],
}

function section(title: string, body: string): string {
  if (!body.trim()) return ''
  return `<h2>${escapeHtml(title)}</h2><p>${escapeHtml(body).replace(/\n/g, '<br>')}</p>`
}

function eventList(title: string, items: MonthlyEmailEvent[], empty: string): string {
  if (items.length === 0) {
    return `<h2>${escapeHtml(title)}</h2><p>${escapeHtml(empty)}</p>`
  }
  const rows = items.map((item) => (
    `<li><strong>${escapeHtml(item.title)}</strong><br>${escapeHtml(item.kindLabel)} · ${escapeHtml(item.whenLabel)}<br><a href="${escapeHtml(item.href)}">Open in the doctor portal</a></li>`
  )).join('')
  return `<h2>${escapeHtml(title)}</h2><ul>${rows}</ul>`
}

export function monthlyDoctorEmailHtml(draft: MonthlyEmailDraft): string {
  const partner = draft.partner
  const partnerBlock = partner
    ? [
        '<h2>This month\'s partner</h2>',
        `<p><strong>${escapeHtml(partner.name)}</strong></p>`,
        partner.headline ? `<p>${escapeHtml(partner.headline)}</p>` : '',
        partner.body ? `<p>${escapeHtml(partner.body).replace(/\n/g, '<br>')}</p>` : '',
        partner.perkTitle ? `<p><strong>Member perk:</strong> ${escapeHtml(partner.perkTitle)}</p>` : '<p>The member perk is on the partner page in your portal.</p>',
        `<p><a href="https://www.neurochiro.co/doctor/partners/${escapeHtml(partner.slug)}">See the partner and the member deal</a></p>`,
        '<p>If you want an introduction, open the partner page and tap I am interested. Your contact details go to the partner only if you choose to share them.</p>',
      ].join('')
    : '<h2>This month\'s partner</h2><p>No partner feature is selected for this draft yet.</p>'

  const body = [
    `<p>${escapeHtml(draft.previewText || 'A note from Dr. Ray for NeuroChiro members.')}</p>`,
    partnerBlock,
    section('From the community', draft.communityNews),
    eventList('Coming up', draft.events, 'No partner events are scheduled yet.'),
    eventList('Watch the replay', draft.replays, 'Replays will show here after a live demo, lecture, or Weekly Adjustment spot.'),
    section('Member spotlight', draft.spotlight),
    section('Seminars', draft.seminarsNote),
    '<p>You are getting this because you are a NeuroChiro member doctor.</p>',
  ].join('')

  return wrapEmail(body)
}

export function monthlyDoctorEmailText(draft: MonthlyEmailDraft): string {
  const lines = [
    draft.subject,
    '',
    draft.previewText,
    '',
    draft.partner ? `This month's partner: ${draft.partner.name}` : 'This month\'s partner: not selected',
    draft.partner?.perkTitle ? `Member perk: ${draft.partner.perkTitle}` : '',
    '',
    draft.communityNews,
    '',
    draft.spotlight,
    '',
    draft.seminarsNote,
  ]
  return lines.filter((line, index, all) => line !== '' || all[index - 1] !== '').join('\n')
}

export function monthlyEmailSendGuard(): { allowed: false; reason: string } {
  return {
    allowed: false,
    reason: MONTHLY_EMAIL_SEND_LOCKED
      ? 'Member sends are locked. This draft can be previewed, and a test can go only to Dr. Ray.'
      : 'Member sends are locked.',
  }
}
