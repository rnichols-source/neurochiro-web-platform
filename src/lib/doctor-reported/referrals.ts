export const REFERRAL_CHANNELS = ['instagram', 'website', 'phone', 'walk_in', 'other'] as const
export const REFERRAL_STATUSES = ['inquired', 'scheduled', 'came_in', 'started_care', 'not_scheduled'] as const

export type ReferralChannel = (typeof REFERRAL_CHANNELS)[number]
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number]

export const CHANNEL_LABELS: Record<ReferralChannel, string> = {
  instagram: 'Instagram',
  website: 'Website',
  phone: 'Phone',
  walk_in: 'Walk-in',
  other: 'Other',
}

export const STATUS_LABELS: Record<ReferralStatus, string> = {
  inquired: 'Inquired',
  scheduled: 'Scheduled',
  came_in: 'Came in',
  started_care: 'Started care',
  not_scheduled: 'Not scheduled',
}

export function isReferralChannel(value: unknown): value is ReferralChannel {
  return typeof value === 'string' && (REFERRAL_CHANNELS as readonly string[]).includes(value)
}

export function isReferralStatus(value: unknown): value is ReferralStatus {
  return typeof value === 'string' && (REFERRAL_STATUSES as readonly string[]).includes(value)
}

export function cleanPatientLabel(value: unknown): string | null {
  const text = String(value || '').trim().slice(0, 40)
  return text || null
}

export function cleanNote(value: unknown): string | null {
  const text = String(value || '').trim().slice(0, 400)
  return text || null
}
