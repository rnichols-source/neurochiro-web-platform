import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'
import { ONBOARDING_CONFIG } from './onboarding-config.ts'
import { ONBOARDING_VIDEOS_URL } from './onboarding-videos/config.ts'
import { goLiveWelcomeEmail } from './go-live/welcome-email.ts'

// The live onboarding call was retired. New members watch the onboarding videos instead.
// The Calendly event is switched off, so any link to it is a dead page. Built from pieces
// so this file does not contain the full link itself.
const RETIRED_SLUG = ['neurochiro', 'onboarding', 'call'].join('-')

const ROOT = join(import.meta.dirname, '..', '..')
const SCAN_DIRS = ['src', 'public', 'emails', 'supabase/migrations']
const SKIP_DIRS = new Set(['node_modules', '.next', '_archive'])

function files(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) out.push(...files(path))
    else if (/\.(ts|tsx|js|mjs|json|html|md|sql|txt)$/.test(name) && !/\.test\.ts$/.test(name)) out.push(path)
  }
  return out
}

describe('retired onboarding call link', () => {
  it('is not in any source, public, email or migration file', () => {
    const hits: string[] = []
    for (const dir of SCAN_DIRS) {
      for (const file of files(join(ROOT, dir))) {
        if (readFileSync(file, 'utf8').includes(RETIRED_SLUG)) hits.push(relative(ROOT, file))
      }
    }
    assert.deepEqual(hits, [])
  })

  it('is not in the onboarding config', () => {
    assert.equal('CALENDLY_ONBOARDING' in ONBOARDING_CONFIG, false)
    assert.equal(JSON.stringify(ONBOARDING_CONFIG).includes(RETIRED_SLUG), false)
  })

  it('stays out of the welcome email, which sends the onboarding videos link instead', () => {
    const mail = goLiveWelcomeEmail({
      to: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      practiceName: 'Harbor Nervous System',
      city: 'Greenville',
      area: '',
      profileUrl: 'https://neurochiro.co/directory/ada-lovelace',
      at: new Date('2026-12-04T15:00:00.000Z'),
    })
    assert.equal(mail.html.includes(RETIRED_SLUG), false)
    assert.equal(mail.html.includes(ONBOARDING_VIDEOS_URL), true)
  })
})
