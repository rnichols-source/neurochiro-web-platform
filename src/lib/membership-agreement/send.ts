import 'server-only'

import { Resend } from 'resend'
import { wrapEmail } from '@/lib/email-template'
import { signedCopyHtml, signedCopyPdf, type SignedRecord } from './copy.ts'
import { markCopyEmailed, markSent } from './store.ts'
import type { SigningRequest } from './store.ts'
import { signingUrl, siteBase } from './tokens.ts'
import { welcomeAgreementHtml } from './welcome-copy.ts'

export const AGREEMENT_COPY_OWNER = 'drray@neurochirodirectory.com'

/**
 * Signed copies go out from production only, so testing on a preview never emails a doctor or Dr. Ray.
 * MEMBERSHIP_AGREEMENT_EMAILS=true forces sending anywhere, =false turns it off everywhere.
 */
export function agreementEmailsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.MEMBERSHIP_AGREEMENT_EMAILS === 'false') return false
  if (env.MEMBERSHIP_AGREEMENT_EMAILS === 'true') return true
  return env.VERCEL_ENV === 'production'
}

/** Emails the signed copy (HTML plus PDF) to the doctor and to Dr. Ray. Never throws. */
export async function sendSignedCopy(record: SignedRecord): Promise<boolean> {
  const owner = (process.env.MEMBERSHIP_AGREEMENT_COPY_TO || AGREEMENT_COPY_OWNER).trim()
  const to = Array.from(new Set([record.email, owner].filter((e) => e.includes('@'))))
  if (!agreementEmailsEnabled()) {
    console.info('[membership-agreement] signed copy not emailed outside production', { id: record.id, recipients: to.length })
    return false
  }
  const key = process.env.RESEND_API_KEY
  if (!key || to.length === 0) return false
  try {
    const pdf = await signedCopyPdf(record)
    const resend = new Resend(key)
    const result = await resend.emails.send({
      from: 'Dr. Ray <ray@neurochirodirectory.com>',
      to,
      replyTo: owner,
      subject: `Signed: NeuroChiro membership agreement, ${record.fullName}`,
      html: wrapEmail(signedCopyHtml(record)),
      attachments: [
        {
          filename: `NeuroChiro-Membership-Agreement-${record.fullName.replace(/[^a-z0-9]+/gi, '-')}.pdf`,
          content: Buffer.from(pdf),
        },
      ],
    })
    if (result.error) {
      console.error('[membership-agreement] signed copy email failed', result.error.name || 'error')
      return false
    }
    await markCopyEmailed(record.id)
    return true
  } catch (error) {
    console.error('[membership-agreement] signed copy email failed', error instanceof Error ? error.name : 'error')
    return false
  }
}

/**
 * Emails a member their personal signing link (the admin "Resend link" button). Never throws.
 * Like the signed copy, it only sends from production unless MEMBERSHIP_AGREEMENT_EMAILS=true.
 */
export async function sendSigningLink(request: SigningRequest): Promise<{ sent: boolean; reason?: string }> {
  if (request.signedAt) return { sent: false, reason: 'This member already signed.' }
  if (!request.email.includes('@')) return { sent: false, reason: 'No email on file.' }
  if (!agreementEmailsEnabled()) return { sent: false, reason: 'Emails are off outside production.' }
  const key = process.env.RESEND_API_KEY
  if (!key) return { sent: false, reason: 'Email is not set up.' }
  try {
    const owner = (process.env.MEMBERSHIP_AGREEMENT_COPY_TO || AGREEMENT_COPY_OWNER).trim()
    const first = request.fullName.split(' ')[0] || 'Doctor'
    const url = signingUrl(request.token, siteBase())
    const resend = new Resend(key)
    const result = await resend.emails.send({
      from: 'Dr. Ray <ray@neurochirodirectory.com>',
      to: [request.email],
      replyTo: owner,
      subject: 'Your NeuroChiro membership agreement',
      html: wrapEmail(`<p>Hi Dr. ${first.replace(/[<>&"]/g, '')},</p>${welcomeAgreementHtml(url, request.plan)}<p>Dr. Ray</p>`),
    })
    if (result.error) return { sent: false, reason: 'The email could not be sent.' }
    await markSent(request.id, 'emailed')
    return { sent: true }
  } catch (error) {
    console.error('[membership-agreement] link email failed', error instanceof Error ? error.name : 'error')
    return { sent: false, reason: 'The email could not be sent.' }
  }
}
