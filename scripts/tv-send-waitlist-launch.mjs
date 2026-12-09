#!/usr/bin/env node
/**
 * Email the NeuroChiro TV waitlist that reservations are open (prepay now, plan starts January 1, 2027).
 * Dry run unless you pass --apply. Nothing is sent by deploying; Dr. Ray decides when to run --apply.
 *
 *   node scripts/tv-send-waitlist-launch.mjs
 *   node scripts/tv-send-waitlist-launch.mjs --apply
 *
 * Needs SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, and RESEND_API_KEY for --apply.
 */
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { TV_LAUNCH_EMAIL_SUBJECT, launchWaitlistEmailHtml, launchWaitlistEmailText } from '../src/lib/tv/waitlist-email.ts'

const apply = process.argv.includes('--apply')
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.')
  process.exit(1)
}
const supabase = createClient(url, key)
const { data, error } = await supabase.from('tv_waitlist').select('*').is('notified_at', null).order('created_at')
if (error) {
  console.error('Could not read tv_waitlist:', error.message)
  process.exit(1)
}
const rows = data || []
console.log(`${rows.length} waitlist address${rows.length === 1 ? '' : 'es'} not yet notified.`)
for (const row of rows) console.log(' -', row.email, row.name || '', row.is_member ? '(member)' : '')

if (!apply) {
  console.log('Dry run. Pass --apply to send the launch email and set notified_at.')
  process.exit(0)
}

const resendKey = process.env.RESEND_API_KEY
if (!resendKey) {
  console.error('Set RESEND_API_KEY to send.')
  process.exit(1)
}
const resend = new Resend(resendKey)
const from = 'Dr. Ray <ray@neurochirodirectory.com>'
const replyTo = 'drray@neurochirodirectory.com'
const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
const sent = []
for (const row of rows) {
  const first = (row.name || '').trim().split(/\s+/)[0]
  const result = await resend.emails.send({
    from,
    to: row.email,
    replyTo,
    subject: TV_LAUNCH_EMAIL_SUBJECT,
    html: launchWaitlistEmailHtml({ firstName: first, siteBase }),
    text: launchWaitlistEmailText({ firstName: first, siteBase }),
  })
  if (result.error) {
    console.error('Failed:', row.email, result.error.message || result.error.name)
    continue
  }
  sent.push(row.id)
  console.log('Sent', row.email)
}
if (sent.length) {
  const { error: upd } = await supabase.from('tv_waitlist').update({ notified_at: new Date().toISOString() }).in('id', sent)
  if (upd) console.error('Could not set notified_at:', upd.message)
  else console.log(`Marked ${sent.length} notified.`)
}
