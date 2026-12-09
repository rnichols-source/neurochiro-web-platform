/** Pure helpers for "Request Info" on partner pages. No database or network here, so it is testable. */

export const INFO_REQUEST_NOTIFY_TO = 'drray@neurochirodirectory.com'

export type InfoRequestInput = {
  name: string
  email: string
  clinic: string
  message: string
  shareContact: boolean
}

export type CleanInfoRequest = InfoRequestInput

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function cleanInfoRequest(input: Partial<InfoRequestInput>): CleanInfoRequest | { error: string } {
  const name = String(input.name || '').trim().slice(0, 120)
  const email = String(input.email || '').trim().toLowerCase().slice(0, 200)
  const clinic = String(input.clinic || '').trim().slice(0, 160)
  const message = String(input.message || '').trim().slice(0, 2000)
  if (!name) return { error: 'Add your name.' }
  if (!EMAIL_RE.test(email)) return { error: 'Add a valid email address.' }
  return { name, email, clinic, message, shareContact: input.shareContact === true }
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function paragraph(text: string): string {
  return `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`
}

/** The partner only sees who asked when the doctor ticked the share box. */
export function partnerEmail(vendorName: string, req: CleanInfoRequest, dashboardUrl: string): { subject: string; html: string } {
  if (req.shareContact) {
    return {
      subject: `New info request from ${req.name} on NeuroChiro`,
      html: [
        `<h1>A NeuroChiro doctor wants to hear from ${escapeHtml(vendorName)}</h1>`,
        `<p><strong>Name:</strong> ${escapeHtml(req.name)}<br><strong>Practice:</strong> ${escapeHtml(req.clinic || 'Not given')}<br><strong>Email:</strong> ${escapeHtml(req.email)}</p>`,
        req.message ? `<p><strong>What they asked:</strong></p>${paragraph(req.message)}` : '',
        '<p>They chose to share their name, practice and email with you so you can follow up. Reply to this email to reach them.</p>',
        `<p><a href="${dashboardUrl}">See all requests in your partner dashboard</a></p>`,
      ].join(''),
    }
  }
  return {
    subject: `A NeuroChiro doctor asked about ${vendorName}`,
    html: [
      `<h1>A doctor asked about ${escapeHtml(vendorName)}</h1>`,
      '<p>A doctor used Request Info on your NeuroChiro partner page. They chose not to share their contact details, so NeuroChiro will follow up with them directly. It is counted in your partner dashboard.</p>',
      `<p><a href="${dashboardUrl}">Open your partner dashboard</a></p>`,
    ].join(''),
  }
}

/** NeuroChiro's own notice always has the full request so the team can follow up. */
export function noticeEmail(vendorName: string, req: CleanInfoRequest, partnerTo: string | null, partnerSent: boolean): { subject: string; html: string } {
  return {
    subject: `Partner info request: ${vendorName}${req.shareContact ? '' : ' (doctor kept contact private)'}`,
    html: [
      `<h1>Request Info for ${escapeHtml(vendorName)}</h1>`,
      `<p><strong>Name:</strong> ${escapeHtml(req.name)}<br><strong>Practice:</strong> ${escapeHtml(req.clinic || 'Not given')}<br><strong>Email:</strong> ${escapeHtml(req.email)}</p>`,
      req.message ? paragraph(req.message) : '<p>No message.</p>',
      `<p><strong>Shared contact with the partner:</strong> ${req.shareContact ? 'Yes' : 'No. Follow up with the doctor yourself.'}</p>`,
      `<p><strong>Partner email:</strong> ${partnerTo ? `${escapeHtml(partnerTo)} (${partnerSent ? 'sent' : 'failed'})` : 'none on file'}</p>`,
    ].join(''),
  }
}
