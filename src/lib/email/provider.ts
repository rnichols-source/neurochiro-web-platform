import 'server-only'

/**
 * Email provider abstraction.
 * General mail (no patient data) can use Resend. Mail that carries patient data (PHI), such as
 * practice member invitations, must use a provider that has signed a BAA with NeuroChiro.
 * Resend will not sign a BAA, so it is never allowed for PHI mail.
 */
export type EmailAttachment = { filename: string; content: Uint8Array | Buffer; contentType?: string }

export type EmailMessage = {
  from: string
  to: string | string[]
  subject: string
  text: string
  html?: string
  replyTo?: string
  headers?: Record<string, string>
  attachments?: EmailAttachment[]
}

export type EmailSendResult = { ok: true; id: string | null; dryRun?: boolean } | { ok: false; error: string }

export interface EmailProvider {
  readonly id: 'resend' | 'ses' | 'dry-run'
  /** True only when NeuroChiro has a signed BAA covering this provider. */
  readonly baaCovered: boolean
  send(message: EmailMessage): Promise<EmailSendResult>
}

class ResendProvider implements EmailProvider {
  readonly id = 'resend' as const
  readonly baaCovered = false
  async send(message: EmailMessage): Promise<EmailSendResult> {
    const key = process.env.RESEND_API_KEY
    if (!key) return { ok: false, error: 'Email is not configured on this server.' }
    const { Resend } = await import('resend')
    const resend = new Resend(key)
    const sent = await resend.emails.send({
      from: message.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      ...(message.html ? { html: message.html } : {}),
      ...(message.replyTo ? { replyTo: message.replyTo } : {}),
      ...(message.headers ? { headers: message.headers } : {}),
      ...(message.attachments?.length
        ? { attachments: message.attachments.map((a) => ({ filename: a.filename, content: Buffer.from(a.content), contentType: a.contentType })) }
        : {}),
    })
    if (sent.error) return { ok: false, error: sent.error.message || 'Email failed.' }
    return { ok: true, id: sent.data?.id || null }
  }
}

/**
 * Amazon SES under the AWS BAA. Not wired yet on purpose.
 * TODO(patient-import): after the AWS BAA is accepted in AWS Artifact and the sending domain is verified,
 * add the SES client (@aws-sdk/client-sesv2 SendEmail) here and set PATIENT_EMAIL_PROVIDER=ses.
 */
class SesProvider implements EmailProvider {
  readonly id = 'ses' as const
  readonly baaCovered = true
  async send(): Promise<EmailSendResult> {
    return { ok: false, error: 'Amazon SES is not set up yet. No email was sent.' }
  }
}

/** Logs that a message would go out. Never touches the network and never logs the address or body. */
class DryRunProvider implements EmailProvider {
  readonly id = 'dry-run' as const
  readonly baaCovered = true
  async send(message: EmailMessage): Promise<EmailSendResult> {
    const count = Array.isArray(message.to) ? message.to.length : 1
    console.info(`[email:dry-run] would send "${message.subject.slice(0, 40)}" to ${count} recipient(s)`)
    return { ok: true, id: null, dryRun: true }
  }
}

/** Mail with no patient data: agreement copies, office notices. */
export function generalEmailProvider(): EmailProvider {
  return new ResendProvider()
}

/**
 * Mail that carries patient data. Defaults to dry-run so nothing goes to patients until
 * PATIENT_EMAIL_PROVIDER is set to a BAA-covered provider AND PATIENT_IMPORT_INVITES_LIVE=true.
 */
export function phiEmailProvider(): EmailProvider {
  const live = process.env.PATIENT_IMPORT_INVITES_LIVE === 'true'
  const choice = (process.env.PATIENT_EMAIL_PROVIDER || 'dry-run').trim().toLowerCase()
  if (!live) return new DryRunProvider()
  const provider: EmailProvider = choice === 'ses' ? new SesProvider() : new DryRunProvider()
  if (!provider.baaCovered) return new DryRunProvider()
  return provider
}
