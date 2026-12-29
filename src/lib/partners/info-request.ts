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

export const PRIVATE_INTEREST_COPY =
  'A member doctor is interested. Dr. Ray will make the introduction.'

/** The partner only sees who asked when the doctor ticked the share box. */
export function partnerEmail(vendorName: string, req: CleanInfoRequest, dashboardUrl: string): { subject: string; html: string } {
  if (req.shareContact) {
    return {
      subject: `A member doctor is interested in ${vendorName}`,
      html: [
        `<h1>A NeuroChiro member doctor is interested in ${escapeHtml(vendorName)}</h1>`,
        `<p><strong>Name:</strong> ${escapeHtml(req.name)}<br><strong>Practice:</strong> ${escapeHtml(req.clinic || 'Not given')}<br><strong>Email:</strong> ${escapeHtml(req.email)}</p>`,
        req.message ? `<p><strong>What they asked:</strong></p>${paragraph(req.message)}` : '',
        '<p>They chose to share their name, practice and email with you so you can follow up. Reply to this email to reach them.</p>',
        `<p><a href="${dashboardUrl}">See all requests in your partner portal</a></p>`,
      ].join(''),
    }
  }
  return {
    subject: `A member doctor is interested in ${vendorName}`,
    html: [
      `<h1>A member doctor is interested in ${escapeHtml(vendorName)}</h1>`,
      `<p>${PRIVATE_INTEREST_COPY}</p>`,
      `<p><a href="${dashboardUrl}">Open requests in your partner portal</a></p>`,
    ].join(''),
  }
}

export function partnerPortalNotice(req: CleanInfoRequest): { title: string; body: string } {
  if (req.shareContact) {
    return {
      title: 'A member doctor is interested',
      body: `${req.name} shared their name, practice, and email so you can follow up.`,
    }
  }
  return {
    title: 'A member doctor is interested',
    body: PRIVATE_INTEREST_COPY,
  }
}

/** Dr. Ray is the only internal recipient. The notice always has the full request so he can make the introduction. */
export function noticeEmail(vendorName: string, req: CleanInfoRequest, partnerTo: string | null, partnerSent: boolean): { subject: string; html: string } {
  return {
    subject: `Doctor interest: ${vendorName}${req.shareContact ? '' : ' (doctor kept contact private)'}`,
    html: [
      `<h1>A member doctor is interested in ${escapeHtml(vendorName)}</h1>`,
      `<p><strong>Name:</strong> ${escapeHtml(req.name)}<br><strong>Practice:</strong> ${escapeHtml(req.clinic || 'Not given')}<br><strong>Email:</strong> ${escapeHtml(req.email)}</p>`,
      req.message ? paragraph(req.message) : '<p>No message.</p>',
      `<p><strong>Shared contact with the partner:</strong> ${req.shareContact ? 'Yes' : 'No. Make the introduction yourself.'}</p>`,
      `<p><strong>Partner email:</strong> ${partnerTo ? `${escapeHtml(partnerTo)} (${partnerSent ? 'sent' : 'failed'})` : 'none on file'}</p>`,
    ].join(''),
  }
}
