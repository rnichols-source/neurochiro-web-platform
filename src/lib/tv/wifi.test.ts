import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decryptWifiPassword, encryptWifiPassword, wifiKeyConfigured, wifiKeyFromEnv, WIFI_KEY_ENV } from './wifi-crypto.ts'
import { validateWifi, wifiDueForDeletion, type WifiInput } from './wifi-fields.ts'

const base: WifiInput = { ssid: 'Rouskas Office', password: 'correct horse 9', security: 'WPA2', hidden: false, note: '', hasSavedPassword: false }
const goodKey = Buffer.alloc(32, 7).toString('base64')

test('validateWifi: all blank changes nothing', () => {
  assert.deepEqual(validateWifi({ ...base, ssid: '', password: '' }), { ok: true, value: null })
})

test('validateWifi: a normal WPA2 network keeps the exact password (spaces included)', () => {
  const result = validateWifi(base)
  assert.ok(result.ok && result.value)
  assert.equal(result.value.ssid, 'Rouskas Office')
  assert.equal(result.value.security, 'WPA2')
  assert.equal(result.value.newPassword, 'correct horse 9')
  assert.equal(result.value.clearPassword, false)
})

test('validateWifi: unknown security falls back to WPA2', () => {
  const result = validateWifi({ ...base, security: 'WEP' })
  assert.ok(result.ok && result.value)
  assert.equal(result.value.security, 'WPA2')
})

test('validateWifi: password rules', () => {
  assert.equal(validateWifi({ ...base, password: 'short' }).ok, false)
  assert.equal(validateWifi({ ...base, password: 'x'.repeat(64) }).ok, false)
  assert.equal(validateWifi({ ...base, password: 'a'.repeat(64).replace(/a/g, 'f') }).ok, true)
  assert.equal(validateWifi({ ...base, password: '' }).ok, false)
  assert.equal(validateWifi({ ...base, ssid: '', password: 'hunter2hunter2' }).ok, false)
})

test('validateWifi: a blank password keeps a saved one', () => {
  const result = validateWifi({ ...base, password: '', hasSavedPassword: true })
  assert.ok(result.ok && result.value)
  assert.equal(result.value.newPassword, null)
  assert.equal(result.value.clearPassword, false)
})

test('validateWifi: Open network stores no password and clears a saved one', () => {
  const result = validateWifi({ ...base, security: 'Open', password: 'ignored-password', hasSavedPassword: true })
  assert.ok(result.ok && result.value)
  assert.equal(result.value.newPassword, null)
  assert.equal(result.value.clearPassword, true)
})

test('validateWifi: network name limits and an ethernet-only note', () => {
  assert.equal(validateWifi({ ...base, ssid: 'x'.repeat(33) }).ok, false)
  assert.equal(validateWifi({ ...base, ssid: 'é'.repeat(17) }).ok, false)
  const note = validateWifi({ ...base, ssid: '', password: '', note: 'We use ethernet' })
  assert.ok(note.ok && note.value)
  assert.equal(note.value.ssid, null)
  assert.equal(note.value.note, 'We use ethernet')
  assert.equal(note.value.newPassword, null)
})

test('crypto: round trip, random IV, and no plain text in the output', () => {
  const key = wifiKeyFromEnv({ [WIFI_KEY_ENV]: goodKey })
  assert.ok(key)
  const a = encryptWifiPassword('Sup3r secret pass', 'row-1', key)
  const b = encryptWifiPassword('Sup3r secret pass', 'row-1', key)
  assert.notEqual(a, b)
  assert.ok(a.startsWith('v1.'))
  assert.ok(!a.includes('Sup3r'))
  assert.equal(decryptWifiPassword(a, 'row-1', key), 'Sup3r secret pass')
})

test('crypto: wrong row, wrong key, tampering and junk all fail closed', () => {
  const key = wifiKeyFromEnv({ [WIFI_KEY_ENV]: goodKey })!
  const other = Buffer.alloc(32, 9)
  const stored = encryptWifiPassword('pw-12345678', 'row-1', key)
  assert.equal(decryptWifiPassword(stored, 'row-2', key), null)
  assert.equal(decryptWifiPassword(stored, 'row-1', other), null)
  const parts = stored.split('.')
  parts[3] = Buffer.from('tampered').toString('base64url')
  assert.equal(decryptWifiPassword(parts.join('.'), 'row-1', key), null)
  assert.equal(decryptWifiPassword('not a ciphertext', 'row-1', key), null)
})

test('crypto: a missing or malformed key is treated as not configured', () => {
  assert.equal(wifiKeyConfigured({}), false)
  assert.equal(wifiKeyConfigured({ [WIFI_KEY_ENV]: '' }), false)
  assert.equal(wifiKeyConfigured({ [WIFI_KEY_ENV]: Buffer.alloc(16, 1).toString('base64') }), false)
  assert.equal(wifiKeyConfigured({ [WIFI_KEY_ENV]: 'not base64 !!' }), false)
  assert.equal(wifiKeyConfigured({ [WIFI_KEY_ENV]: goodKey }), true)
})

test('auto delete: shipped after submit, or 30 days old', () => {
  const now = new Date('2026-12-20T12:00:00Z')
  assert.equal(wifiDueForDeletion({ wifiSubmittedAt: '2026-12-15T12:00:00Z', shipped: false, shippedAt: null }, now), false)
  assert.equal(wifiDueForDeletion({ wifiSubmittedAt: '2026-12-15T12:00:00Z', shipped: true, shippedAt: '2026-12-18T12:00:00Z' }, now), true)
  assert.equal(wifiDueForDeletion({ wifiSubmittedAt: '2026-12-19T12:00:00Z', shipped: true, shippedAt: '2026-12-18T12:00:00Z' }, now), false)
  assert.equal(wifiDueForDeletion({ wifiSubmittedAt: '2026-11-19T12:00:00Z', shipped: false, shippedAt: null }, now), true)
  assert.equal(wifiDueForDeletion({ wifiSubmittedAt: null, shipped: false, shippedAt: null }, now), true)
})
