/**
 * "Reserve now" email for the NeuroChiro TV waitlist (was the Jan 1 launch email; checkout opened early as a prepay
 * reservation on Dec 8, 2026, so the list should hear now, not on January 1). Pure: safe in tests and in the send script.
 * Do not send from here. The script (scripts/tv-send-waitlist-launch.mjs) is dry-run unless --apply is passed.
 */
import { TV_PRICES } from './plans.ts'
import { TV_FOUNDING_CAP } from './founding.ts'

const n = (value: number) => value.toLocaleString('en-US')
const F = TV_PRICES.monthly.founding
const FA = TV_PRICES.annual.founding
const N = TV_PRICES.monthly.nonmemberFounding
const NA = TV_PRICES.annual.nonmemberFounding
const FOUNDING_LINE = `The first ${TV_FOUNDING_CAP} offices lock in the founding price, whether or not you are a NeuroChiro member. Members pay Basic $${n(F.branded)}/mo or $${n(FA.branded)}/yr and Custom $${n(F.custom)}/mo or $${n(FA.custom)}/yr. Non-members pay Basic $${n(N.branded)}/mo or $${n(NA.branded)}/yr and Custom $${n(N.custom)}/mo or $${n(NA.custom)}/yr. Each plan has a one-time setup or build fee, charged in the same checkout. Each extra TV has an additional $${n(TV_PRICES.extraScreenSetup)} one-time setup fee. The page shows how many founding spots are left.`
const RESERVE_LINE = `You can reserve today. You pay the one-time fee and your first year (or first month) now, and your plan starts January 1, 2027. We ship your player box directly to your US office and send tracking when it ships. Nothing is charged for December. Cancel before January 1, 2027 for a full refund.`

export const TV_LAUNCH_EMAIL_SUBJECT = 'NeuroChiro TV: reserve your founding spot (plans start January 1, 2027)'

export function launchWaitlistEmailHtml(input: { firstName?: string; siteBase?: string } = {}): string {
  const first = (input.firstName || '').trim() || 'there'
  const base = (input.siteBase || 'https://neurochiro.co').replace(/\/$/, '')
  return `
    <h1>Reserve your NeuroChiro TV spot</h1>
    <p>Hi ${escapeHtml(first)},</p>
    <p>You asked us to keep you posted on NeuroChiro TV. Reservations are open now.</p>
    <p>${RESERVE_LINE}</p>
    <p>${FOUNDING_LINE}</p>
    <p style="text-align:center;margin:28px 0;"><a href="${base}/tv#pricing" style="display:inline-block;background:#D66829;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;">Reserve my spot</a></p>
    <p>Questions? Reply to this email.</p>
  `.trim()
}

export function launchWaitlistEmailText(input: { firstName?: string; siteBase?: string } = {}): string {
  const first = (input.firstName || '').trim() || 'there'
  const base = (input.siteBase || 'https://neurochiro.co').replace(/\/$/, '')
  return [
    `Hi ${first},`,
    '',
    'You asked us to keep you posted on NeuroChiro TV. Reservations are open now.',
    '',
    RESERVE_LINE,
    '',
    FOUNDING_LINE,
    '',
    `Reserve your spot: ${base}/tv#pricing`,
    '',
    'Questions? Reply to this email.',
  ].join('\n')
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
