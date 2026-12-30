import { PARTNER_CALL_URL, partnerPlansSummary } from './offer.ts'
import { escapeHtml } from './info-request.ts'

export const PARTNER_APPLICATION_NOTIFY_TO = 'drray@neurochirodirectory.com'

export type PartnerApplicationMail = {
  companyName: string
  contactName: string
  email: string
  website: string
  category: string
  country: string
  description: string
}

export function applicantEmail(app: PartnerApplicationMail): { subject: string; html: string } {
  return {
    subject: 'We received your NeuroChiro Partner note',
    html: [
      `<h1>Thanks, ${escapeHtml(app.contactName || 'there')}</h1>`,
      `<p>We received your note about ${escapeHtml(app.companyName)}. ${partnerPlansSummary()}</p>`,
      '<p>There is no charge from this form. The next step is a 15-minute partnership call with Dr. Ray.</p>',
      `<p><a href="${PARTNER_CALL_URL}">Book a 15-minute partnership call</a></p>`,
      '<p>neurochiro.co</p>',
    ].join(''),
  }
}

export function applicationNoticeEmail(app: PartnerApplicationMail): { subject: string; html: string } {
  return {
    subject: `Partner application: ${app.companyName}`,
    html: [
      `<h1>New NeuroChiro Partner application</h1>`,
      `<p><strong>Company:</strong> ${escapeHtml(app.companyName)}<br><strong>Contact:</strong> ${escapeHtml(app.contactName)}<br><strong>Email:</strong> ${escapeHtml(app.email)}<br><strong>Website:</strong> ${escapeHtml(app.website || 'Not given')}<br><strong>Category:</strong> ${escapeHtml(app.category)}<br><strong>Country:</strong> ${escapeHtml(app.country)}</p>`,
      `<p>${escapeHtml(app.description)}</p>`,
      `<p>Plans: ${partnerPlansSummary()}</p>`,
    ].join(''),
  }
}
