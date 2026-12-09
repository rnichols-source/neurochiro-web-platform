/**
 * Office WiFi details for NeuroChiro TV (intake form). Pure: no Node-only imports, so it is safe in client code and node tests.
 * The password is validated here but encrypted in wifi-crypto.ts. It is never stored in plain text.
 */

export const WIFI_SECURITY_OPTIONS = [
  { value: 'WPA2', label: 'WPA2 (most common)' },
  { value: 'WPA3', label: 'WPA3' },
  { value: 'Open', label: 'Open (no password)' },
] as const

export type WifiSecurity = (typeof WIFI_SECURITY_OPTIONS)[number]['value']

export const DEFAULT_WIFI_SECURITY: WifiSecurity = 'WPA2'
export const WIFI_NOTE_MAX = 300
/** Auto-delete a stored password this many days after the office submitted it. */
export const WIFI_RETENTION_DAYS = 30

export function isWifiSecurity(value: unknown): value is WifiSecurity {
  return value === 'WPA2' || value === 'WPA3' || value === 'Open'
}

export type WifiInput = {
  ssid: string
  password: string
  security: string
  hidden: boolean
  note: string
  /** True when an encrypted password is already saved for this office (a blank password field keeps it). */
  hasSavedPassword: boolean
}

export type WifiSave = {
  ssid: string | null
  security: WifiSecurity | null
  hidden: boolean
  note: string | null
  /** A new password to encrypt, or null when there is nothing new to store. */
  newPassword: string | null
  /** True when the saved password should be removed (network changed to Open, or the network name was cleared). */
  clearPassword: boolean
}

export type WifiValidation = { ok: true; value: WifiSave | null } | { ok: false; error: string }

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length
}

/**
 * Checks the WiFi part of the intake form.
 * ok with value null means the office left WiFi blank and nothing should change.
 */
export function validateWifi(input: WifiInput): WifiValidation {
  const ssid = input.ssid.trim()
  const note = input.note.trim().slice(0, WIFI_NOTE_MAX)
  const password = input.password
  const security: WifiSecurity = isWifiSecurity(input.security) ? input.security : DEFAULT_WIFI_SECURITY

  if (!ssid) {
    if (password) return { ok: false, error: 'Add your WiFi network name, or clear the WiFi password.' }
    if (!note && !input.hasSavedPassword) return { ok: true, value: null }
    // Only a note (for example "we use ethernet"), or the office cleared its network name.
    return { ok: true, value: { ssid: null, security: null, hidden: false, note: note || null, newPassword: null, clearPassword: input.hasSavedPassword } }
  }
  if (byteLength(ssid) > 32) return { ok: false, error: 'WiFi network names are 32 characters or fewer. Check for extra text.' }
  if (/[\u0000-\u001f\u007f]/.test(ssid) || /[\u0000-\u001f\u007f]/.test(password)) return { ok: false, error: 'The WiFi name or password has a character we cannot use. Retype it.' }

  if (security === 'Open') {
    return { ok: true, value: { ssid, security, hidden: input.hidden, note: note || null, newPassword: null, clearPassword: input.hasSavedPassword } }
  }
  if (!password) {
    if (input.hasSavedPassword) return { ok: true, value: { ssid, security, hidden: input.hidden, note: note || null, newPassword: null, clearPassword: false } }
    return { ok: false, error: 'Enter your WiFi password, or choose Open if your network has no password.' }
  }
  const hex64 = /^[0-9a-fA-F]{64}$/.test(password)
  if (!hex64 && (password.length < 8 || password.length > 63)) return { ok: false, error: 'WiFi passwords are 8 to 63 characters. Check for a missing letter.' }
  return { ok: true, value: { ssid, security, hidden: input.hidden, note: note || null, newPassword: password, clearPassword: false } }
}

/** Whole days between an ISO timestamp and a later date. */
export function daysBetween(fromIso: string, to: Date): number {
  return Math.floor((to.getTime() - new Date(fromIso).getTime()) / 86_400_000)
}

/**
 * Should the cleanup remove this stored password? Yes when it is older than the retention window, or when the box
 * shipped after the password was submitted (the player is set up before shipping). A password an office adds
 * after the ship date is kept until the retention window ends.
 */
export function wifiDueForDeletion(row: { wifiSubmittedAt: string | null; shipped: boolean; shippedAt: string | null }, now: Date): boolean {
  if (!row.wifiSubmittedAt) return true
  if (daysBetween(row.wifiSubmittedAt, now) >= WIFI_RETENTION_DAYS) return true
  if (row.shipped && row.shippedAt && new Date(row.shippedAt).getTime() >= new Date(row.wifiSubmittedAt).getTime()) return true
  return false
}
