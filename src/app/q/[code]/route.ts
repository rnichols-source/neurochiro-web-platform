import { after, NextRequest, NextResponse } from 'next/server'
import { getIP, rateLimit } from '@/lib/rate-limit'
import { deviceKind, isBotAgent, isValidCode, resolveScanTarget, utcDay, visitorHash } from '@/lib/tv/qr'
import { codeByValue, doctorSlug, officeLinksFor, recordScan } from '@/lib/tv/qr-store'

export const dynamic = 'force-dynamic'

const limiter = rateLimit('tv-qr', { maxRequests: 120, windowMs: 60_000 })

function siteBase(req: NextRequest): string {
  if (process.env.VERCEL_ENV === 'production') return (process.env.NEXT_PUBLIC_SITE_URL || 'https://neurochiro.co').replace(/\/$/, '')
  return req.nextUrl.origin
}

function go(url: string): NextResponse {
  const res = NextResponse.redirect(url, 302)
  res.headers.set('Cache-Control', 'no-store')
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}

/**
 * GET /q/<code>: the short link behind every NeuroChiro TV QR.
 * Logs one anonymous scan (office, slide, time, phone type), then sends the patient on. It never blocks a patient:
 * a bad code, a missing table or a slow log all still end in a redirect.
 */
export async function GET(req: NextRequest, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params
  const base = siteBase(req)
  if (!isValidCode(code)) return go(`${base}/tv`)

  const ip = getIP(req)
  const userAgent = (req.headers.get('user-agent') || '').slice(0, 300)
  const row = await codeByValue(code).catch(() => null)
  if (!row || !row.active) return go(`${base}/tv`)

  if (limiter.check(ip).allowed) {
    const hash = visitorHash({ ip, userAgent, code, day: utcDay(new Date()), secret: process.env.CRON_SECRET || 'neurochiro-tv-qr' })
    after(async () => {
      await recordScan(row, { visitorHash: hash, device: deviceKind(userAgent), isBot: isBotAgent(userAgent) })
    })
  }

  const slug = await doctorSlug(row.doctorId).catch(() => null)
  const links = await officeLinksFor(row.subscriptionId)
  const target = resolveScanTarget({ slideKey: row.slideKey, kind: row.targetKind, path: row.targetPath, doctorSlug: slug, officeCode: row.officeCode, base, capture: row.capture, isMemberOffice: Boolean(row.doctorId), links })
  if (target.kind === 'capture') return go(`${base}/tv/hi/${code}`)
  return go(target.url)
}
