import assert from 'node:assert/strict'
import { register } from 'node:module'
import test from 'node:test'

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
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\\.[a-z]+$/i.test(specifier)) {
    return nextResolve(specifier + '.ts', context)
  }
  return nextResolve(specifier, context)
}
`), {
  parentURL: import.meta.url,
  data: { root: new URL('../../', import.meta.url).href },
})

const { TRANSACTIONAL_FROM } = await import('../email-sender.ts')
const { describeEmailError, sendTeamInviteEmail } = await import('./invite-email.ts')

const input = { to: 'teammate@example.com', name: 'Sam', clinicName: 'Example Chiropractic', inviterName: 'Dr. Example', token: 'abc' }

test('the shared transactional sender uses the verified Resend domain', () => {
  assert.equal(TRANSACTIONAL_FROM, 'NeuroChiro <support@neurochirodirectory.com>')
  assert.doesNotMatch(TRANSACTIONAL_FROM, /@neurochiro\.co>/)
})

test('missing API key is reported as not sent with a reason', async () => {
  const before = process.env.RESEND_API_KEY
  delete process.env.RESEND_API_KEY
  try {
    const result = await sendTeamInviteEmail(input)
    assert.deepEqual(result, { sent: false, error: 'RESEND_API_KEY is not set' })
  } finally {
    if (before !== undefined) process.env.RESEND_API_KEY = before
  }
})

test('describeEmailError keeps the Resend name, message and status', () => {
  assert.equal(
    describeEmailError({ name: 'validation_error', message: 'The neurochiro.co domain is not verified.', statusCode: 403 }),
    'validation_error: The neurochiro.co domain is not verified. (HTTP 403)',
  )
  assert.equal(describeEmailError(new Error('network down')), 'Error: network down')
  assert.equal(describeEmailError(null), 'Unknown email error')
})

test('team invites no longer read RESEND_FROM_EMAIL or the unverified hello@ fallback', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('./invite-email.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /RESEND_FROM_EMAIL/)
  assert.doesNotMatch(src, /hello@neurochiro\.co/)
})
