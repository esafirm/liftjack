import { expect, test } from 'vitest'
import { cleanPhoto, crc32, MAX_STORED } from '../src/stores/photos.ts'
import { server } from './server.ts'

const bytes = (...parts: (string | number | number[] | Uint8Array)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : typeof p === 'number' ? [p] : [...p])))
const latin = (b: Uint8Array) => Buffer.from(b).toString('latin1')
const be = (n: number, size: number) => Array.from({ length: size }, (_, i) => (n >>> ((size - 1 - i) * 8)) & 0xff)
const le = (n: number, size: number) => be(n, size).reverse()

const seg = (marker: number, ...body: Parameters<typeof bytes>) => {
  const b = bytes(...body)
  return bytes(0xff, marker, be(b.length + 2, 2), b)
}
const JFIF = seg(0xe0, 'JFIF\0', [1, 1, 0, 0, 1, 0, 1, 0, 0])
const frame = (w: number, h: number) => seg(0xc0, 8, be(h, 2), be(w, 2), 1, [1, 0x11, 0])
const SCAN = bytes(seg(0xda, 1, [1, 0], [0, 63, 0]), [1, 2, 0xff, 0, 3, 0xff, 0xd0, 4])
const END = [0xff, 0xd9]
const jpeg = (w = 30, h = 20, ...extra: Uint8Array[]) => bytes([0xff, 0xd8], JFIF, ...extra, seg(0xdb, Array(65).fill(1)), frame(w, h), seg(0xc4, Array(20).fill(0)), SCAN, END)
/** Camera data: a place, and which way up, in either byte order. */
const exif = (orientation: number, n: typeof be = be) =>
  seg(0xe1, 'Exif\0\0', n === be ? 'MM' : 'II', n(42, 2), n(8, 4), n(2, 2), n(0x010f, 2), n(2, 2), n(4, 4), 'GPS\0', n(0x0112, 2), n(3, 2), n(1, 4), n(orientation, 2), [0, 0], n(0, 4), 'GPSLatitude=51.5')

const chunk = (type: string, ...body: Parameters<typeof bytes>) => {
  const b = bytes(type, ...body)
  return bytes(be(b.length - 4, 4), b, be(crc32(b), 4))
}
const PNG = '\x89PNG\r\n\x1a\n'
const png = (w = 30, h = 20, ...extra: Uint8Array[]) => bytes(PNG, chunk('IHDR', be(w, 4), be(h, 4), [8, 2, 0, 0, 0]), ...extra, chunk('IDAT', [1, 2, 3]), chunk('IEND'))

const part = (type: string, ...body: Parameters<typeof bytes>) => {
  const b = bytes(...body)
  return bytes(type, le(b.length, 4), b, b.length % 2 ? 0 : [])
}
const webp = (...parts: Uint8Array[]) => {
  const b = bytes('WEBP', ...parts)
  return bytes('RIFF', le(b.length, 4), b)
}
const lossy = (w: number, h: number) => part('VP8 ', [0x10, 0, 0, 0x9d, 1, 0x2a], le(w, 2), le(h, 2), 7)
const extended = (flags: number, w: number, h: number) => part('VP8X', [flags, 0, 0, 0], le(w - 1, 3), le(h - 1, 3))

const refusal = (b: Uint8Array) => {
  try {
    cleanPhoto(b)
    return 'taken'
  } catch (err: any) {
    return err.code ?? String(err)
  }
}

test('a plain picture stays byte for byte, and its bytes say what it is', () => {
  expect(cleanPhoto(jpeg())).toEqual({ type: 'image/jpeg', data: jpeg() })
  expect(cleanPhoto(png())).toEqual({ type: 'image/png', data: png() })
  expect(cleanPhoto(webp(lossy(30, 20)))).toEqual({ type: 'image/webp', data: webp(lossy(30, 20)) })
  const lossless = webp(part('VP8L', 0x2f, le(29 | (19 << 14), 4), 1))
  expect(cleanPhoto(lossless).data).toEqual(lossless)
})

test('a JPEG keeps its colours and which way up it is, and nothing else a camera wrote', () => {
  const icc = seg(0xe2, 'ICC_PROFILE\0', [1, 1], 'colours')
  const adobe = seg(0xee, 'Adobe', [0, 100, 0, 0, 0, 0, 1])
  const secrets = [
    exif(6), seg(0xe1, 'http://ns.adobe.com/xap/1.0/\0GPSLatitude'), seg(0xe2, 'MPF\0GPS'), seg(0xed, 'Photoshop 3.0\0GPS'), seg(0xfe, 'GPS comment'), seg(0xe0, 'JFXX\0\x10GPS'),
  ]
  const upright = bytes([0xff, 0xe1, 0, 34], 'Exif\0\0MM\0*', be(8, 4), be(1, 2), be(0x0112, 2), be(3, 2), be(1, 4), be(6, 2), [0, 0], be(0, 4))
  const src = bytes(jpeg(30, 20, icc, adobe, ...secrets), 'GPS film of a motion photo')
  const { data } = cleanPhoto(src)
  expect(latin(data)).not.toContain('GPS')
  expect(data).toEqual(bytes([0xff, 0xd8], JFIF, upright, jpeg(30, 20, icc, adobe).subarray(2 + JFIF.length)))
  expect(cleanPhoto(data).data).toEqual(data)
  expect(cleanPhoto(jpeg(30, 20, exif(6, le))).data).toEqual(cleanPhoto(jpeg(30, 20, exif(6))).data)
  // Upright, out of range or unreadable needs no note.
  for (const e of [exif(1), exif(9), exif(0), seg(0xe1, 'Exif\0\0MM\0*', be(0xffffff, 4))]) expect(cleanPhoto(jpeg(30, 20, e)).data).toEqual(jpeg())

  // The small picture in a JFIF header, and what sits between the scans of a progressive one.
  const thumb = seg(0xe0, 'JFIF\0', [1, 1, 0, 0, 1, 0, 1, 1, 1], 'GPS')
  expect(cleanPhoto(bytes([0xff, 0xd8], thumb, jpeg().subarray(2 + JFIF.length))).data).toEqual(jpeg())
  const scans = (between: Uint8Array) => bytes(jpeg().subarray(0, -2), between, SCAN, END)
  expect(cleanPhoto(scans(exif(1))).data).toEqual(scans(bytes()))
})

test('a PNG and a WebP lose their notes too', () => {
  const colour = chunk('gAMA', be(45455, 4))
  const notes = ['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME', 'prVt'].map((t) => chunk(t, 'GPS'))
  expect(cleanPhoto(bytes(png(30, 20, colour, ...notes), 'GPS after the end')).data).toEqual(png(30, 20, colour))

  const noted = webp(extended(0x3c, 30, 20), part('ICCP', 'colours'), part('ALPH', 1), lossy(30, 20), part('EXIF', 'GPS'), part('XMP ', 'GPS!'), part('NOTE', 'GPS'))
  expect(cleanPhoto(bytes(noted, 'GPS')).data).toEqual(webp(extended(0x30, 30, 20), part('ICCP', 'colours'), part('ALPH', 1), lossy(30, 20)))
})

test('what isn\'t a whole picture is refused', () => {
  const [j, p, w] = [jpeg(), png(), webp(extended(0, 30, 20), lossy(30, 20))]
  for (const whole of [j, p, w]) {
    for (let n = 0; n < whole.length; n++) expect(refusal(whole.subarray(0, n)), `${n} of ${whole.length}`).toBe('PHOTO_INVALID')
  }
  const broken = p.slice()
  broken[45]! ^= 1
  const bad = {
    words: bytes('<svg onload=alert(1)>'), gif: bytes('GIF89a', Array(50).fill(0)), 'a wrong checksum': broken,
    'no scan': bytes([0xff, 0xd8], JFIF, frame(3, 3), END), 'a scan first': bytes([0xff, 0xd8], SCAN, frame(3, 3), END), 'two frames': jpeg(3, 3, frame(4, 4)),
    'no width': jpeg(0, 5), 'an arithmetic one': jpeg(3, 3, seg(0xc9, Array(9).fill(1))), 'a part no reader knows': png(3, 3, chunk('ABCD')),
    'no pixels': bytes(PNG, chunk('IHDR', be(3, 4), be(3, 4), [8, 2, 0, 0, 0]), chunk('IEND')), 'a canvas of another size': webp(extended(0, 31, 20), lossy(30, 20)),
    'an animation': webp(extended(2, 30, 20), part('ANIM', Array(6).fill(0)), part('ANMF', Array(16).fill(0))), 'two pictures': webp(lossy(3, 3), lossy(3, 3)),
  }
  for (const [what, b] of Object.entries(bad)) expect(refusal(b), what).toBe('PHOTO_INVALID')
  for (const [what, b] of Object.entries({ area: png(8000, 8000), side: png(13000, 10), jpeg: jpeg(13000, 10), webp: webp(extended(0, 13000, 10), lossy(30, 20)) })) expect(refusal(b), what).toBe('PHOTO_TOO_LARGE')
})

/** A user with an exercise of their own, and ways to send and get its photo. */
async function fixture() {
  const s = server()
  const u = await s.user()
  const id = (await u.post('/exercises', { name: 'Sled', muscle_group: 'chest' })).data.id as number
  const path = `/exercises/${id}/photo`
  const form = (b: Uint8Array, field = 'photo') => {
    const f = new FormData()
    f.append(field, new File([b as Uint8Array<ArrayBuffer>], 'evil.html', { type: 'text/html' }))
    return f
  }
  const raw = (query = '', token = u.token) => s.app.request(`/api/v1${path}${query}`, { headers: { Authorization: `Bearer ${token}` } })
  const held = () => s.ctx.db.all<{ id: string }>('SELECT id FROM exercise_photos').map((r) => r.id)
  return { s, u, id, path, form, raw, held }
}

test('a photo is stored clean, served under its own id, replaced and removed', async () => {
  const { u, id, path, form, raw, held } = await fixture()
  const first = await u.put(path, form(jpeg(30, 20, exif(6))))
  expect(first.status).toBe(200)
  const v = first.data.photo_id
  expect(v).toMatch(/^[0-9a-f]{32}$/)
  const res = await raw(`?size=full&v=${v}`)
  expect(new Uint8Array(await res.arrayBuffer())).toEqual(cleanPhoto(jpeg(30, 20, exif(6))).data)
  expect(Object.fromEntries(['content-type', 'x-content-type-options', 'cache-control'].map((h) => [h, res.headers.get(h)]))).toEqual({
    'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=31536000, immutable',
  })
  for (const stale of ['', '?v=old']) expect((await raw(stale)).headers.get('cache-control')).toBe('private, no-cache')

  const second = (await u.put(path, form(png()))).data.photo_id
  expect(second).not.toBe(v)
  expect(held()).toEqual([second])
  expect((await raw()).headers.get('content-type')).toBe('image/png')
  // An edit keeps it.
  expect((await u.put(`/exercises/${id}`, { name: 'Sled 2', muscle_group: 'chest' })).data.photo_id).toBe(second)

  for (let i = 0; i < 2; i++) expect((await u.delete(path)).data).not.toHaveProperty('photo_id')
  expect(held()).toEqual([])
  expect((await raw()).status).toBe(404)
})

test('a photo is its owner\'s alone', async () => {
  const { s, u, path, form, raw, held } = await fixture()
  const { photo_id } = (await u.put(path, form(jpeg()))).data
  const other = await s.user()
  for (const r of [await other.get(`${path}?v=${photo_id}`), await other.put(path, form(jpeg())), await other.delete(path)]) expect([r.status, r.body.code]).toEqual([404, 'EXERCISE_NOT_FOUND'])
  for (const method of ['GET', 'PUT', 'DELETE']) expect((await s.call(method, path)).body.code).toBe('SIGN_IN_REQUIRED')
  expect(held()).toEqual([photo_id])
  expect((await raw()).status).toBe(200)

  const catalog = `/exercises/${s.exercise('Qcatalog')}/photo`
  expect((await u.put(catalog, form(jpeg()))).body.code).toBe('EXERCISE_NOT_CUSTOM')
  expect((await u.get(catalog)).body.code).toBe('EXERCISE_NOT_FOUND')
})

test('an upload that is no photo, or too much of one, leaves things as they were', async () => {
  const { u, path, form, held } = await fixture()
  const { photo_id } = (await u.put(path, form(jpeg()))).data
  const codes = [form(bytes('not a photo')), form(jpeg(), 'file'), new FormData(), 'text', form(bytes(jpeg().subarray(0, -2), Array(MAX_STORED).fill(1), END))]
  const got = []
  for (const b of codes) got.push((await u.put(path, b)).body.code)
  expect(got).toEqual([...Array(4).fill('PHOTO_INVALID'), 'PHOTO_TOO_LARGE'])
  expect(held()).toEqual([photo_id])
})
