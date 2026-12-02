/**
 * Is this picture a real photo, or a texture, background or flat graphic?
 *
 * Site builders hand the share image (og:image) and hero background to the build, and on many sites that is
 * a marble or wood texture, a solid colour block or a pattern. Those passed the size checks and became the
 * profile banner or a gallery photo. The checks here read a small copy of the picture and measure how much
 * detail it holds. They never block a picture that cannot be read: an unknown picture is kept.
 */

export type PhotoStats = {
  /** Spread of brightness, 0 to 255. Flat colour is near 0. */
  lumaStd: number
  /** Share of pixels that sit on an edge, 0 to 1. Textures and gradients have almost none. */
  edgeDensity: number
  /** Share of pixels in the most common colour bucket, 0 to 1. A solid block is near 1. */
  topShare: number
  /** Share of pixels in the three most common colour buckets. */
  top3Share: number
  /** Number of distinct colour buckets holding at least 1 percent of pixels. */
  colorBuckets: number
}

const SAMPLE = 96

/** Brightness spread, edge share and colour spread of a small copy of the image. Null when the image cannot be decoded. */
export async function photoStats(bytes: Uint8Array): Promise<PhotoStats | null> {
  try {
    const sharp = (await import('sharp')).default
    const { data, info } = await sharp(Buffer.from(bytes), { failOn: 'none' })
      .rotate()
      .resize(SAMPLE, SAMPLE, { fit: 'inside' })
      .removeAlpha()
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true })
    const width = info.width
    const height = info.height
    if (!width || !height || info.channels < 3) return null
    return statsFromRgb(data, width, height, info.channels)
  } catch {
    return null
  }
}

/** Pure part of photoStats, so tests can feed pixels without an image file. */
export function statsFromRgb(data: ArrayLike<number>, width: number, height: number, channels = 3): PhotoStats {
  const count = width * height
  const luma = new Float32Array(count)
  const buckets = new Map<number, number>()
  let sum = 0
  for (let i = 0; i < count; i += 1) {
    const r = data[i * channels]
    const g = data[i * channels + 1]
    const b = data[i * channels + 2]
    const y = 0.299 * r + 0.587 * g + 0.114 * b
    luma[i] = y
    sum += y
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
    buckets.set(key, (buckets.get(key) || 0) + 1)
  }
  const mean = sum / count
  let variance = 0
  for (let i = 0; i < count; i += 1) variance += (luma[i] - mean) ** 2
  let edges = 0
  let compared = 0
  for (let y = 0; y < height - 1; y += 1) {
    for (let x = 0; x < width - 1; x += 1) {
      const here = luma[y * width + x]
      const gradient = Math.abs(here - luma[y * width + x + 1]) + Math.abs(here - luma[(y + 1) * width + x])
      compared += 1
      if (gradient >= 24) edges += 1
    }
  }
  const sorted = [...buckets.values()].sort((a, b) => b - a)
  return {
    lumaStd: Math.sqrt(variance / count),
    edgeDensity: compared ? edges / compared : 0,
    topShare: (sorted[0] || 0) / count,
    top3Share: ((sorted[0] || 0) + (sorted[1] || 0) + (sorted[2] || 0)) / count,
    colorBuckets: sorted.filter((n) => n / count >= 0.01).length,
  }
}

/** True for a texture, background, gradient or flat graphic. False for anything that looks like a photograph. */
export function looksLikeTexture(stats: PhotoStats | null): boolean {
  if (!stats) return false
  // One or two colours cover the picture: solid block, simple graphic, logo on a plain colour.
  if (stats.top3Share >= 0.9 && stats.edgeDensity < 0.12) return true
  // Almost no edges and hardly any brightness spread: smooth gradient or blurred background.
  if (stats.edgeDensity < 0.02 && stats.lumaStd < 40) return true
  // Soft, low-contrast pattern with a handful of colours: marble, paper, fabric, wood grain.
  if (stats.lumaStd < 30 && stats.edgeDensity < 0.1 && stats.colorBuckets <= 10) return true
  return false
}

const STOCK_HOSTS = /(?:^|\.)(shutterstock|istockphoto|gettyimages|adobestock|stock\.adobe|unsplash|pexels|pixabay|depositphotos|dreamstime|123rf|freepik|bigstock|alamy|stocksy|canva)\.(?:com|net|co|io)$/i
const STOCK_NAMES = /(shutterstock|istock|gettyimages|getty[-_]images|adobestock|unsplash|nsplsh|pexels|pixabay|depositphotos|dreamstime|123rf|freepik|bigstock|alamy|stocksy|stock[-_ ]?(?:photo|image|pic)|sample[-_ ]image|placeholder|lorem)/i
/** Wix free stock library files start with the media account id 11062b. */
const WIX_STOCK = /\/media\/11062b_/i

/** Obvious stock: a stock library host, a stock library file name, or a Wix free stock file. */
export function looksLikeStock(url: string, alt = ''): boolean {
  let host = ''
  let path = url
  try {
    const parsed = new URL(url)
    host = parsed.hostname
    path = decodeURIComponent(parsed.pathname)
  } catch {
    path = url
  }
  if (host && STOCK_HOSTS.test(host)) return true
  if (WIX_STOCK.test(path)) return true
  return STOCK_NAMES.test(path) || STOCK_NAMES.test(alt)
}

/** A real photograph is anything that is not a texture. An image that cannot be read is kept. */
export async function isRealPhoto(bytes: Uint8Array): Promise<boolean> {
  return !looksLikeTexture(await photoStats(bytes))
}
