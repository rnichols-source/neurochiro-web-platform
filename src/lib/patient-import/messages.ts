import type { InviteStep } from './policy.ts'

export type InviteMessageInput = {
  step: InviteStep
  firstName: string
  clinicName: string
  acceptUrl: string
  declineUrl: string
  unsubscribeUrl: string
  postalAddress: string
}

function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Invitation email. No health information: only the office name and the patient's first name. */
export function inviteEmail(input: InviteMessageInput): { subject: string; text: string; html: string } {
  const clinic = input.clinicName.trim() || 'Your chiropractic office'
  const first = input.firstName.trim() || 'there'
  const subject = input.step === 'invite'
    ? `${clinic} invited you to NeuroChiro`
    : `Reminder: ${clinic} invited you to NeuroChiro`
  const reminderLine = input.step === 'reminder_2' ? 'This is the last reminder we will send.' : 'We will send at most two reminders.'
  const lines = [
    `Hi ${first},`,
    `${clinic} uses NeuroChiro to share care resources with their patients, and they asked us to invite you.`,
    'A NeuroChiro account is free. Nothing is set up until you accept.',
    `Accept the invitation: ${input.acceptUrl}`,
    `Not interested? Tell us and we will delete your information: ${input.declineUrl}`,
    reminderLine,
    `Sent by NeuroChiro (Aligned Ventures, LLC) for ${clinic}. ${input.postalAddress}`,
    `Stop these emails: ${input.unsubscribeUrl}`,
  ]
  const html = `<p>Hi ${esc(first)},</p>
<p>${esc(clinic)} uses NeuroChiro to share care resources with their patients, and they asked us to invite you.</p>
<p>A NeuroChiro account is free. Nothing is set up until you accept.</p>
<p><a href="${esc(input.acceptUrl)}" style="display:inline-block;background:#D66829;color:#fff;padding:12px 22px;border-radius:10px;font-weight:700;text-decoration:none">Accept the invitation</a></p>
<p>Not interested? <a href="${esc(input.declineUrl)}">Tell us and we will delete your information.</a></p>
<p>${esc(reminderLine)}</p>
<p style="font-size:12px;color:#6b7280">Sent by NeuroChiro (Aligned Ventures, LLC) for ${esc(clinic)}. ${esc(input.postalAddress)}<br><a href="${esc(input.unsubscribeUrl)}">Stop these emails</a></p>`
  return { subject, text: lines.join('\n\n'), html }
}

/** Invitation text. Only sent when the office certified written consent with a date. */
export function inviteText(input: { clinicName: string; acceptUrl: string }): string {
  const clinic = input.clinicName.trim() || 'Your chiropractic office'
  return `NeuroChiro for ${clinic}: ${clinic} invited you to a free NeuroChiro account. ${input.acceptUrl} Msg & data rates may apply. Reply STOP to opt out, HELP for help.`
}

/** Patient consent screen statements. Stored with the claim. */
export const PATIENT_CONSENT_VERSION = 'pmda-patient-v1'
export const PATIENT_CONSENTS: { key: string; label: string }[] = [
  { key: 'adult', label: 'I am 18 or older.' },
  { key: 'account', label: 'I want a free NeuroChiro account, and I agree to the Terms of Service and Privacy Policy.' },
  { key: 'link_office', label: 'Link my account to this office so they can share care resources with me. I can change this in my account at any time.' },
]

export function validatePatientConsent(input: Record<string, unknown> | null | undefined): boolean {
  return PATIENT_CONSENTS.every((c) => input?.[c.key] === true)
}
