import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The profile page fetches through createServerSupabase(), which reads cookies.
// Prerendering such a page (generateStaticParams) makes every profile fail at
// runtime with "Page changed from static to dynamic ... reason: cookies".
// Until those fetches use a cookie-free client, the page must stay dynamic.
const page = readFileSync(new URL('../app/(public)/directory/[slug]/page.tsx', import.meta.url), 'utf8')
const actions = readFileSync(new URL('../app/(public)/directory/actions.ts', import.meta.url), 'utf8')

test('profile page is not prerendered while its data fetch reads cookies', () => {
  const usesCookieClient = /createServerSupabase\(\)/.test(actions)
  const prerenders = /export\s+(async\s+)?function\s+generateStaticParams/.test(page)
  assert.ok(!(usesCookieClient && prerenders), 'remove generateStaticParams or move the profile fetches to a cookie-free client')
})
