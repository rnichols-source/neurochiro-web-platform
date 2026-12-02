import { COMMITMENT_MONTHS } from './text.ts'

function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** One line for the welcome or onboarding email. Paste as is. */
export function welcomeAgreementLine(url: string): string {
  return `Sign your membership agreement (2 minutes): ${url}`
}

/** Optional second line that says what the form does. */
export function welcomeAgreementDetail(plan: 'monthly' | 'annual' | null = null): string {
  const commitment = plan === 'monthly' ? ` It confirms your ${COMMITMENT_MONTHS}-month commitment on the monthly plan.` : ''
  return `Your details are filled in already. Check them, initial, and sign.${commitment} A signed copy is emailed to you.`
}

/** The same block as HTML, for emails built in code. */
export function welcomeAgreementHtml(url: string, plan: 'monthly' | 'annual' | null = null): string {
  const href = esc(url)
  return `<p><strong>Sign your membership agreement (2 minutes):</strong> <a href="${href}">${href}</a><br>${esc(welcomeAgreementDetail(plan))}</p>`
}
