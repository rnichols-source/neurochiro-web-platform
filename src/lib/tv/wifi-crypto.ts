/**
 * AES-256-GCM encryption for office WiFi passwords. Server only (Node crypto).
 * The key lives in the NEUROCHIRO_TV_WIFI_KEY environment variable: 32 random bytes, base64 encoded.
 * Stored format: v1.<iv>.<tag>.<ciphertext>, each part base64url. The row id is bound in as authenticated data,
 * so a ciphertext copied onto another row will not decrypt. Never log a password or a decrypted value.
 */
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

export const WIFI_KEY_ENV = 'NEUROCHIRO_TV_WIFI_KEY'
const VERSION = 'v1'

/** The key from the environment, or null when it is missing or not exactly 32 bytes of base64. */
export function wifiKeyFromEnv(env: Record<string, string | undefined> = process.env): Buffer | null {
  const raw = (env[WIFI_KEY_ENV] || '').trim()
  if (!raw || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(raw)) return null
  const key = Buffer.from(raw, 'base64')
  return key.length === 32 ? key : null
}

export function wifiKeyConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return wifiKeyFromEnv(env) !== null
}

function aad(rowId: string): Buffer {
  return Buffer.from(`neurochiro-tv-wifi:${rowId}`, 'utf8')
}

export function encryptWifiPassword(plain: string, rowId: string, key: Buffer): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(aad(rowId))
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [VERSION, iv.toString('base64url'), tag.toString('base64url'), body.toString('base64url')].join('.')
}

/** The password, or null if the value is malformed, the key is wrong, or the row id does not match. */
export function decryptWifiPassword(stored: string, rowId: string, key: Buffer): string | null {
  try {
    const [version, iv, tag, body] = stored.split('.')
    if (version !== VERSION || !iv || !tag || !body) return null
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'))
    decipher.setAAD(aad(rowId))
    decipher.setAuthTag(Buffer.from(tag, 'base64url'))
    return Buffer.concat([decipher.update(Buffer.from(body, 'base64url')), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}
