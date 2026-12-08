import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`
let root = ''
export function initialize(data) { root = data.root }
export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'server-only') {
    return { url: 'data:text/javascript,export {}', shortCircuit: true }
  }
  if (specifier.startsWith('@/')) {
    return { url: root + specifier.slice(2) + '.ts', shortCircuit: true }
  }
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[a-z]+$/i.test(specifier)) {
    return nextResolve(specifier + '.ts', context)
  }
  return nextResolve(specifier, context)
}
`), {
  parentURL: import.meta.url,
  data: { root: new URL('../', import.meta.url).href },
})

import { describeEmailError, logResendResult, SEMINARS_FROM, TRANSACTIONAL_FROM } from './email-sender.ts'
const { seminarsFrom } = await import('./seminars/emails.ts')

test('seminar and transactional senders use the verified Resend domain', () => {
  assert.equal(TRANSACTIONAL_FROM, 'NeuroChiro <support@neurochirodirectory.com>')
  assert.equal(SEMINARS_FROM, 'NeuroChiro Seminars <support@neurochirodirectory.com>')
})

test('seminarsFrom ignores the sender env override', () => {
  const before = process.env.RESEND_FROM_SEMINARS
  process.env.RESEND_FROM_SEMINARS = 'NeuroChiro Seminars <seminars@neurochiro.co>'
  try {
    assert.equal(seminarsFrom(), SEMINARS_FROM)
  } finally {
    if (before === undefined) delete process.env.RESEND_FROM_SEMINARS
    else process.env.RESEND_FROM_SEMINARS = before
  }
})

test('logResendResult reports a rejected send and stays quiet on success', () => {
  const calls: string[] = []
  const original = console.error
  console.error = (...args: unknown[]) => { calls.push(args.join(' ')) }
  try {
    const failed = logResendResult('[test]', { error: { name: 'validation_error', message: 'The neurochiro.co domain is not verified.', statusCode: 403 } })
    assert.equal(failed, 'validation_error: The neurochiro.co domain is not verified. (HTTP 403)')
    assert.equal(logResendResult('[test]', { error: null }), null)
    assert.equal(calls.length, 1)
  } finally {
    console.error = original
  }
  assert.equal(describeEmailError(undefined), 'Unknown email error')
})

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(ts|tsx|js|mjs)$/.test(name) && !/\.test\./.test(name)) out.push(p)
  }
  return out
}

test('no email sender in src uses an address on the unverified neurochiro.co domain', () => {
  const offenders: string[] = []
  for (const file of walk(join(process.cwd(), 'src'))) {
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(/from:\s*[^\n]*?<?([a-z0-9._-]+)@([a-z0-9.-]+\.[a-z]+)>?/gi)) {
      const domain = m[2].toLowerCase()
      if (domain === 'neurochiro.co') offenders.push(`${file}: ${m[0].trim()}`)
    }
    if (/RESEND_FROM_SEMINARS|RESEND_FROM_EMAIL\b/.test(src)) offenders.push(`${file}: reads a sender env override`)
  }
  assert.deepEqual(offenders, [])
})
