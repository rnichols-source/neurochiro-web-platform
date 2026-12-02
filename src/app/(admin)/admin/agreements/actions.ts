'use server'

import { revalidatePath } from 'next/cache'
import { checkAdminAuth } from '@/lib/admin-auth'
import { copiedLinkForDoctor, replaceLinkForDoctor, signingLinkForDoctor } from '@/lib/membership-agreement/link-service'
import { sendSigningLink } from '@/lib/membership-agreement/send'

export type LinkActionResult = { ok: true; url: string; message?: string } | { ok: false; error: string }

async function guard(): Promise<string | null> {
  try {
    await checkAdminAuth()
    return null
  } catch {
    return 'Admin sign-in required.'
  }
}

function cleanId(value: unknown): string | null {
  return typeof value === 'string' && /^[0-9a-f-]{36}$/i.test(value) ? value : null
}

/** Copy link button: creates the link on first use, stamps the sent date, returns the URL to copy. */
export async function copyAgreementLink(doctorId: string): Promise<LinkActionResult> {
  const denied = await guard()
  if (denied) return { ok: false, error: denied }
  const id = cleanId(doctorId)
  if (!id) return { ok: false, error: 'Member not found.' }
  const link = await copiedLinkForDoctor(id)
  if ('error' in link) return { ok: false, error: link.error }
  revalidatePath('/admin/agreements')
  return { ok: true, url: link.url }
}

/** Resend link button: emails the member their link (production only). */
export async function resendAgreementLink(doctorId: string): Promise<LinkActionResult> {
  const denied = await guard()
  if (denied) return { ok: false, error: denied }
  const id = cleanId(doctorId)
  if (!id) return { ok: false, error: 'Member not found.' }
  const link = await signingLinkForDoctor(id)
  if ('error' in link) return { ok: false, error: link.error }
  const sent = await sendSigningLink(link.request)
  revalidatePath('/admin/agreements')
  if (!sent.sent) return { ok: false, error: sent.reason || 'The email was not sent.' }
  return { ok: true, url: link.url, message: `Link emailed to ${link.request.email}.` }
}

/** New link button: the old link stops working. Only for members who have not signed. */
export async function replaceAgreementLink(doctorId: string): Promise<LinkActionResult> {
  const denied = await guard()
  if (denied) return { ok: false, error: denied }
  const id = cleanId(doctorId)
  if (!id) return { ok: false, error: 'Member not found.' }
  const link = await replaceLinkForDoctor(id)
  if ('error' in link) return { ok: false, error: link.error }
  revalidatePath('/admin/agreements')
  return { ok: true, url: link.url, message: 'New link created. The old one no longer works.' }
}
