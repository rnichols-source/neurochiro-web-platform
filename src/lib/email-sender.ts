/**
 * The transactional sender the rest of the site uses. Its domain,
 * neurochirodirectory.com, is verified in Resend. The bare neurochiro.co domain
 * is not, so Resend rejects sends from addresses like hello@neurochiro.co.
 */
export const TRANSACTIONAL_FROM = 'NeuroChiro <support@neurochirodirectory.com>'
