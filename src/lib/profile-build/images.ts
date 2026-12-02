import type { PageDocument } from './types.ts'
import { isRealPhoto, looksLikeStock } from './photo-quality.ts'
import { fullSizeImageUrl, resolveHref } from './urls.ts'

export type SiteImage = { src: string; alt: string; page: string; pageUrl: string; index: number }

function attr(tag: string, name: string): string {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>]+))`, 'i'))
  return (match?.[1] || match?.[2] || match?.[3] || '').trim()
}

const NOT_A_PHOTO = /logo|icon|favicon|sprite|badge|pixel|emoji|\.svg(?:$|\?)|spacer|avatar-default|placeholder/i

/** Every real-looking image on the pages, in page order, with its alt text. */
export function readSiteImages(pages: PageDocument[]): SiteImage[] {
  const seen = new Set<string>()
  const images: SiteImage[] = []
  for (const page of pages) {
    for (const found of page.html.matchAll(/<img\b[^>]*>/gi)) {
      const tag = found[0]
      const raw = attr(tag, 'data-src') || attr(tag, 'data-image') || attr(tag, 'src')
      if (!raw) continue
      const resolved = resolveHref(page.url, raw)
      const src = resolved ? fullSizeImageUrl(resolved) : ''
      if (!src || seen.has(src)) continue
      const alt = attr(tag, 'alt')
      if (NOT_A_PHOTO.test(`${src} ${alt} ${attr(tag, 'class')}`)) continue
      seen.add(src)
      images.push({ src, alt, page: page.kind, pageUrl: page.url, index: found.index ?? 0 })
    }
  }
  return images
}

export type ImageSize = { width: number; height: number }

/** Reads width and height from the file header. Returns null for anything it does not recognise. */
export function imageSize(bytes: Uint8Array): ImageSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50) {
    return { width: view.getUint32(16), height: view.getUint32(20) }
  }
  if (bytes.length > 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return { width: view.getUint16(6, true), height: view.getUint16(8, true) }
  }
  if (bytes.length > 30 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57 && bytes[9] === 0x45) {
    const kind = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15])
    if (kind === 'VP8X') {
      return { width: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)), height: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)) }
    }
    if (kind === 'VP8 ') return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff }
    if (kind === 'VP8L') {
      const bits = view.getUint32(21, true)
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
    }
    return null
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1
        continue
      }
      const marker = bytes[offset + 1]
      if (marker === 0xff) {
        offset += 1
        continue
      }
      if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        offset += 2
        continue
      }
      const length = view.getUint16(offset + 2)
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: view.getUint16(offset + 7), height: view.getUint16(offset + 5) }
      }
      offset += 2 + length
    }
  }
  return null
}

/** A headshot or gallery photo has to be a real picture: not a small icon, and not a thin strip. Unknown sizes pass. */
export function isUsablePhotoSize(size: ImageSize | null, minSide = 300): boolean {
  if (!size || !size.width || !size.height) return true
  if (Math.min(size.width, size.height) < minSide) return false
  const ratio = size.width / size.height
  return ratio >= 0.4 && ratio <= 3.5
}

/**
 * Drops gallery candidates that are small icons or thin strips (social icons, logos and
 * badges on Wix and Squarespace sites have hash file names, so the name filter misses them),
 * stock photos by host or file name, and textures, backgrounds and flat graphics by how little detail they hold.
 * An image that cannot be fetched or measured is kept, as before.
 */
export async function vetGalleryPhotos(
  urls: string[],
  fetchOne: (url: string) => Promise<{ bytes: Uint8Array } | null>,
  limit = 12,
): Promise<string[]> {
  const candidates = urls.slice(0, limit)
  const checked = await Promise.all(candidates.map(async (url) => {
    try {
      if (looksLikeStock(url)) return { url, ok: false }
      const image = await fetchOne(url)
      if (!image) return { url, ok: true }
      if (!isUsablePhotoSize(imageSize(image.bytes), 400)) return { url, ok: false }
      return { url, ok: await isRealPhoto(image.bytes) }
    } catch {
      return { url, ok: true }
    }
  }))
  return checked.filter((item) => item.ok).map((item) => item.url)
}

/** A banner needs a wide, large photo. Portraits, squares and small thumbnails are not banners. */
export function isBannerShape(size: ImageSize | null): boolean {
  if (!size || !size.width || !size.height) return false
  const ratio = size.width / size.height
  return size.width >= 1000 && ratio >= 1.4 && ratio <= 4
}

function nameTokens(name: string): string[] {
  return name
    .replace(/\b(dr|doctor|dc|d\.c|md)\b\.?/gi, ' ')
    .split(/[^A-Za-z]+/)
    .map((token) => token.toLowerCase())
    .filter((token) => token.length >= 3)
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Finds the photo that belongs to one named doctor, two ways.
 * 1. The image's alt text or file name carries that doctor's last name and nobody else's.
 * 2. Many sites (Squarespace, Wix) leave alt text empty and use file names like IMG_14.jpg. Then the
 *    image sitting right next to the doctor's name heading is used, but only when it is clearly the
 *    closest one: under 5,000 characters of markup away and at least 1.5 times closer than any other photo.
 */
export function photoForPerson(images: SiteImage[], name: string, otherNames: string[], pages: PageDocument[] = []): string {
  const tokens = nameTokens(name)
  const last = tokens[tokens.length - 1]
  if (!last) return ''
  const others = otherNames.map((other) => nameTokens(other).pop()).filter((token): token is string => Boolean(token) && token !== last)
  const blobOf = (image: SiteImage) => {
    let file = image.src
    try {
      file = decodeURIComponent(new URL(image.src).pathname.split('/').pop() || '')
    } catch {
      file = image.src
    }
    return `${image.alt} ${file}`.toLowerCase()
  }
  const byLabel = images.find((image) => {
    const blob = blobOf(image)
    return blob.includes(last) && !others.some((other) => blob.includes(other))
  })
  if (byLabel) return byLabel.src

  const first = tokens[0]
  if (!first || first === last) return ''
  const heading = new RegExp(`>[^<]{0,25}?(?:Dr\\.?\\s*)?${escapeRegex(first)}\\s+(?:[A-Za-z.]+\\s+)?${escapeRegex(last)}\\b[^<]{0,40}<`, 'i')
  let best: { src: string; distance: number; margin: number } | null = null
  for (const page of pages) {
    const match = heading.exec(page.html)
    if (!match) continue
    const here = images.filter((image) => image.pageUrl === page.url)
    if (here.length < 2) continue
    const ranked = here
      .map((image) => ({ src: image.src, distance: Math.abs(image.index - match.index) }))
      .sort((a, b) => a.distance - b.distance)
    const nearest = ranked[0]
    const next = ranked[1]
    if (nearest.distance > 5000 || next.distance < nearest.distance * 1.5) continue
    if (!best || nearest.distance < best.distance) best = { ...nearest, margin: next.distance / Math.max(nearest.distance, 1) }
  }
  return best?.src || ''
}

const BANNER_WORDS = /exterior|storefront|front of|building|office|clinic|practice|waiting|lobby|reception|treatment room|inside|interior/i
const NOT_BANNER = /logo|badge|certif|award|association|member of|network|docs\b|headshot|portrait|team|meet dr/i

/**
 * Order to try photos for the profile banner: pictures of the practice itself first
 * (by alt text), then the rest of the gallery. Badges, logos and portraits are left out.
 */
export function rankBannerCandidates(images: SiteImage[], galleryUrls: string[]): string[] {
  const scored = images
    .filter((image) => (image.page === 'home' || image.page === 'about') && !NOT_BANNER.test(`${image.alt} ${image.src}`) && !looksLikeStock(image.src, image.alt))
    .map((image, order) => ({ src: image.src, score: BANNER_WORDS.test(image.alt) ? 2 : 0, order }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((item) => item.src)
  return [...new Set([...scored.filter((_, i) => i < 3), ...galleryUrls, ...scored])].filter((url) => !looksLikeStock(url))
}
