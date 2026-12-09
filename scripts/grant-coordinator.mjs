#!/usr/bin/env node
// Grant or revoke limited coordinator access to the admin Instagram board.
//
// Dry run (default, changes nothing):
//   node scripts/grant-coordinator.mjs --email kenna@neurochirodirectory.com --name Kenna
// Apply:
//   node scripts/grant-coordinator.mjs --email kenna@neurochirodirectory.com --name Kenna --by drray@neurochirodirectory.com --apply
// Revoke:
//   node scripts/grant-coordinator.mjs --email kenna@neurochirodirectory.com --revoke --apply
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
// Requires migration 20261209180000_admin_coordinators.sql. The person must
// already have a NeuroChiro login, and signs out and back in after a grant.

const args = process.argv.slice(2)
function arg(name) {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : undefined
}
const email = String(arg('email') || '').trim().toLowerCase()
const name = String(arg('name') || 'Kenna').trim()
const by = arg('by') || null
const revoke = args.includes('--revoke')
const apply = args.includes('--apply')

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Pass --email with a valid address.')
  process.exit(1)
}
if (!revoke && (/[\u2013\u2014\r\n]/.test(name) || name.length < 1 || name.length > 40)) {
  console.error('--name must be 1 to 40 characters with no dashes or line breaks.')
  process.exit(1)
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
const action = revoke ? `revoke coordinator access for ${email}` : `grant coordinator access to ${email} as "${name}"`

if (!apply) {
  console.log(`Dry run. Would ${action}.`)
  console.log('Add --apply to make the change.')
  process.exit(0)
}
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  process.exit(1)
}

const fn = revoke ? 'revoke_admin_coordinator' : 'grant_admin_coordinator'
const body = revoke ? { p_email: email } : { p_email: email, p_display_name: name, p_granted_by: by }
const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
  method: 'POST',
  headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
const text = await res.text()
if (!res.ok) {
  console.error(`Failed (${res.status}): ${text}`)
  process.exit(1)
}
console.log(`Done: ${action}.`, text)
if (!revoke) console.log('Ask them to sign out and back in, then open https://neurochiro.co/admin/instagram')
