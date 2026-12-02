import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { chooseClinicName, looksSquashed, splitNameSegments } from './clinic-name.ts'
import { vetGalleryPhotos } from './images.ts'
import { isRealPhoto, looksLikeStock, looksLikeTexture, statsFromRgb } from './photo-quality.ts'

const SIDE = 96

function pixels(make: (x: number, y: number) => [number, number, number]): Uint8Array {
  const data = new Uint8Array(SIDE * SIDE * 3)
  for (let y = 0; y < SIDE; y += 1) {
    for (let x = 0; x < SIDE; x += 1) data.set(make(x, y), (y * SIDE + x) * 3)
  }
  return data
}

// A seeded pseudo random generator, so the tests never flake.
function rng(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

const flat = pixels(() => [225, 224, 222])
// Smooth swirls in two near-white greys: what a marble or paper texture looks like at 96 pixels.
const marble = pixels((x, y) => {
  const v = 215 + Math.round(18 * Math.sin(x / 11 + Math.sin(y / 9)) * Math.cos(y / 13))
  return [v, v, v - 2]
})
// Hard-edged blocks of many colours with grain: what a real room or people photo looks like.
const photo = (() => {
  const random = rng(7)
  const palette: [number, number, number][] = [[30, 40, 60], [200, 160, 120], [240, 235, 225], [90, 120, 80], [160, 60, 50], [70, 70, 75], [220, 200, 60], [40, 90, 150], [250, 250, 250], [15, 15, 15]]
  return pixels((x, y) => {
    const block = palette[(Math.floor(x / 14) * 3 + Math.floor(y / 11) * 5) % palette.length]
    const grain = Math.round((random() - 0.5) * 24)
    return [block[0] + grain, block[1] + grain, block[2] + grain].map((n) => Math.max(0, Math.min(255, n))) as [number, number, number]
  })
})()

describe('texture detection', () => {
  it('flags a solid block and a smooth marble texture', () => {
    assert.equal(looksLikeTexture(statsFromRgb(flat, SIDE, SIDE)), true)
    assert.equal(looksLikeTexture(statsFromRgb(marble, SIDE, SIDE)), true)
  })

  it('keeps a detailed photo', () => {
    assert.equal(looksLikeTexture(statsFromRgb(photo, SIDE, SIDE)), false)
  })

  it('never flags a picture it could not read', () => {
    assert.equal(looksLikeTexture(null), false)
  })

  it('reads real image bytes when sharp is available', async (t) => {
    let sharp: (typeof import('sharp'))
    try {
      sharp = (await import('sharp')).default
    } catch {
      t.skip('sharp not installed')
      return
    }
    const solid = await sharp({ create: { width: 1200, height: 500, channels: 3, background: { r: 230, g: 228, b: 224 } } }).jpeg().toBuffer()
    const detailed = await sharp(Buffer.from(photo), { raw: { width: SIDE, height: SIDE, channels: 3 } }).resize(1200, 500, { fit: 'fill', kernel: 'nearest' }).jpeg().toBuffer()
    assert.equal(await isRealPhoto(new Uint8Array(solid)), false)
    assert.equal(await isRealPhoto(new Uint8Array(detailed)), true)
    assert.equal(await isRealPhoto(new Uint8Array([1, 2, 3, 4])), true)
  })
})

describe('stock detection', () => {
  it('flags stock hosts, stock file names and Wix free stock', () => {
    assert.equal(looksLikeStock('https://images.unsplash.com/photo-1?w=2000'), true)
    assert.equal(looksLikeStock('https://cdn.example.com/shutterstock_123456.jpg'), true)
    assert.equal(looksLikeStock('https://static.wixstatic.com/media/11062b_abcdef~mv2.jpg'), true)
    assert.equal(looksLikeStock('https://cdn.example.com/a.jpg', 'Stock photo of a spine'), true)
  })

  it('keeps a practice photo', () => {
    assert.equal(looksLikeStock('https://static.wixstatic.com/media/a1b2c3_abcdef~mv2.jpg'), false)
    assert.equal(looksLikeStock('https://cdn.example.com/office-front.jpg', 'Our office'), false)
  })
})

describe('gallery vetting', () => {
  it('drops stock without fetching and keeps unreadable images', async () => {
    const fetched: string[] = []
    const kept = await vetGalleryPhotos(
      ['https://images.unsplash.com/x.jpg', 'https://c.example/a.jpg'],
      async (url) => {
        fetched.push(url)
        return null
      },
    )
    assert.deepEqual(kept, ['https://c.example/a.jpg'])
    assert.deepEqual(fetched, ['https://c.example/a.jpg'])
  })
})

describe('clinic name', () => {
  it('prefers the real name over a squashed Wix site name', () => {
    const name = chooseClinicName({
      jsonLd: [{ types: ['LocalBusiness'], name: 'Live Well Family Chiropractic' }, { types: ['WebSite'], name: 'LiveWellChiro' }],
      siteName: 'LiveWellChiro',
      ogTitle: 'Live Well Family Chiropractic | Chiropractor | Ajax ON',
      title: 'Live Well Family Chiropractic | Chiropractor | Ajax ON',
    })
    assert.equal(name, 'Live Well Family Chiropractic')
  })

  it('drops the search phrase in front of the practice name', () => {
    const name = chooseClinicName({
      jsonLd: [{ types: ['WebSite'], name: 'Palm Coast Chiropractor | Inner Balance Chiropractic & Wellness' }],
      siteName: 'Palm Coast Chiropractor | Inner Balance Chiropractic & Wellness',
      ogTitle: 'Palm Coast Chiropractor | Inner Balance Chiropractic FL',
      title: 'Palm Coast Chiropractor | Inner Balance Chiropractic FL',
    })
    assert.equal(name, 'Inner Balance Chiropractic & Wellness')
  })

  it('takes the tagline off a Chiro Casa style name and fixes lower case Wix names', () => {
    assert.equal(chooseClinicName({ jsonLd: [{ types: ['WebSite'], name: 'Chiro Casa:  Your Family Chiropractor' }], siteName: 'Chiro Casa:  Your Family Chiropractor', ogTitle: 'Chiro Casa:  Your Family Chiropractor', title: 'Chiro Casa: Your Family Chiropractor' }), 'Chiro Casa')
    assert.equal(chooseClinicName({ jsonLd: [{ types: ['WebSite'], name: 'handsonhealthchirop' }, { types: ['MedicalClinic'], name: 'Hands on Health' }], siteName: 'handsonhealthchirop', ogTitle: 'Chiropractor Care | Hands On Health Chiropractic | Brick Township, NJ', title: 'Chiropractor Care | Hands On Health Chiropractic | Brick Township, NJ' }), 'Hands On Health Chiropractic')
  })

  it('returns blank for a keyword title, so the application name stays', () => {
    assert.equal(chooseClinicName({ jsonLd: [], siteName: '', ogTitle: '', title: 'Lathrup Village Chiropractor Chiropractic Lathrup Village Michigan Chiropractors MI 48076' }), '')
    assert.equal(chooseClinicName({ jsonLd: [], siteName: '', ogTitle: '', title: '' }), '')
  })

  it('does not let a repeated short schema name beat the fuller title name, and ignores bot walls', () => {
    const clinic = { types: ['MedicalClinic'], name: 'Hands on Health' }
    assert.equal(chooseClinicName({ jsonLd: [{ types: ['WebSite'], name: 'handsonhealthchirop' }, clinic, clinic, clinic], siteName: 'handsonhealthchirop', ogTitle: 'Hands On Health Chiropractic | Brick Township, NJ', title: 'Chiropractor Care | Hands On Health Chiropractic | Brick Township, NJ' }), 'Hands On Health Chiropractic')
    assert.equal(chooseClinicName({ jsonLd: [], siteName: '', ogTitle: '', title: 'One moment, please...' }), '')
  })

  it('splits titles and spots squashed names', () => {
    assert.deepEqual(splitNameSegments('A Chiropractic | Ajax ON - Home'), ['A Chiropractic', 'Ajax ON', 'Home'])
    assert.equal(looksSquashed('LiveWellChiro'), true)
    assert.equal(looksSquashed('Crossroads'), false)
    assert.equal(looksSquashed('Live Well Chiro'), false)
  })
})
