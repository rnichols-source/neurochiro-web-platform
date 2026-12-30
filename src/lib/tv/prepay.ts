/**
 * NeuroChiro TV prepay reservations (Dr. Ray, Dec 8, 2026). Pure: safe in client code, server code and node tests.
 *
 * Before January 1, 2027 an office reserves by paying today: the one-time setup or build fee, $199 for each extra TV,
 * plus its first billing period. The plan term starts January 1, 2027 (midnight Eastern):
 *   Annual:  the first year covers Jan 1, 2027 to Jan 1, 2028. The next charge is Jan 1, 2028.
 *   Monthly: the first month is January 2027. The next charge is Feb 1, 2027.
 * Extra TVs follow the same rule. Nothing is charged for December.
 *
 * Stripe shape: one Checkout session in subscription mode. The recurring plan (and extra TV) prices are on the
 * subscription with trial_end set to the END of the prepaid period, and the prepaid period itself is charged today
 * as one-time line items at the same amounts, named with the dates. So the first recurring invoice is the one after
 * the prepaid period, and nobody is charged twice. A full refund is available until January 1, 2027.
 */
import type { TvBilling } from './plans.ts'

/** January 1, 2027, 00:00 America/New_York (EST, UTC-5). */
export const TV_PLAN_STARTS_AT = '2027-01-01T05:00:00.000Z'
export const TV_PLAN_START_LABEL = 'January 1, 2027'
/** End of the prepaid period (and the first recurring charge) for each billing choice, midnight Eastern. */
export const TV_PREPAID_ENDS_AT: Record<TvBilling, string> = {
  annual: '2028-01-01T05:00:00.000Z',
  monthly: '2027-02-01T05:00:00.000Z',
}
export const TV_PREPAID_ENDS_LABEL: Record<TvBilling, string> = {
  annual: 'January 1, 2028',
  monthly: 'February 1, 2027',
}
export const TV_PREPAID_PERIOD_LABEL: Record<TvBilling, string> = {
  annual: 'first year: Jan 1, 2027 to Jan 1, 2028',
  monthly: 'first month: January 2027',
}

/** True until the plan start. While true, checkout is a prepay reservation. */
export function isPrepayPeriod(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(TV_PLAN_STARTS_AT)
}

/** Unix seconds for Stripe subscription_data.trial_end: the end of the prepaid period. */
export function prepaidTrialEnd(billing: TvBilling): number {
  return Math.floor(Date.parse(TV_PREPAID_ENDS_AT[billing]) / 1000)
}

/** Name of the one-time line that pays for the prepaid period. It shows on the Stripe Checkout page and the receipt. */
export function prepaidLineName(tierLabel: string, billing: TvBilling, extra = false): string {
  return `NeuroChiro TV ${tierLabel}${extra ? ', extra TV' : ''}, ${TV_PREPAID_PERIOD_LABEL[billing]}`
}

export const TV_RESERVE_HEADLINE = 'Reserve today. Your plan starts January 1, 2027.'
export const TV_SHIPS_COPY = 'We ship your player box directly to your US office and send tracking when it ships.'
export const TV_REFUND_COPY = 'Cancel before January 1, 2027 for a full refund.'

/** "Next charge: $290 on January 1, 2028." for the plan card and the checkout page. */
export function nextChargeLine(recurringDollars: number, billing: TvBilling, now: Date = new Date()): string {
  const amount = `$${recurringDollars.toLocaleString('en-US')}`
  if (isPrepayPeriod(now)) return `Next charge: ${amount} on ${TV_PREPAID_ENDS_LABEL[billing]}.`
  return `Then ${amount} every ${billing === 'annual' ? 'year' : 'month'}.`
}

/** Text shown above the Pay button on Stripe Checkout during the prepay period. Stripe's own button and summary
 *  still say "trial" in subscription mode (Stripe does not allow changing them), so this text says it is prepaid. */
export function prepayCheckoutMessage(billing: TvBilling, recurringDollars: number): string {
  const amount = `$${recurringDollars.toLocaleString('en-US')}`
  const period = billing === 'annual' ? "Today's payment covers January 1, 2027 to January 1, 2028." : "Today's payment covers January 2027."
  return `Paid today. Your plan starts January 1, 2027. Nothing more is charged until ${TV_PREPAID_ENDS_LABEL[billing]}. ${period} Your next charge is ${amount} on ${TV_PREPAID_ENDS_LABEL[billing]}. If Stripe shows "trial" or "days free", that time is already paid for. Cancel before January 1, 2027 for a full refund.`
}
