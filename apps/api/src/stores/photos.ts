import type { Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { ownExercise } from './custom-exercises.ts'

const MAX_PIXELS = 40_000_000
const MAX_SIDE = 12_000
/** A row in a Durable Object holds 2 MB. The app sends well under one: it scales to 1600 pixels. */
export const MAX_STORED = 1_900_000

export type Photo = { type: 'image/jpeg' | 'image/png' | 'image/webp'; data: Uint8Array }

const invalid = () => new ApiError('PHOTO_INVALID')

function checkSize(width: number, height: number) {
  if (!width || !height) throw invalid()
  if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) throw new ApiError('PHOTO_TOO_LARGE')
}

const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))
const viewOf = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength)
const textAt = (b: Uint8Array, at: number, length: number) => String.fromCharCode(...b.subarray(at, at + length))

function join(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/**
 * The photo with only what is needed to draw it: its real type is read from its bytes, and what
 * a camera adds (the place, the date, a small copy of the picture) is left out. A Worker has no
 * image codec, so the picture itself is kept as it came. Throws PHOTO_INVALID or PHOTO_TOO_LARGE.
 */
export function cleanPhoto(src: Uint8Array): Photo {
  try {
    if (src[0] === 0xff && src[1] === 0xd8) return { type: 'image/jpeg', data: cleanJpeg(src) }
    if (textAt(src, 0, 8) === PNG) return { type: 'image/png', data: cleanPng(src) }
    if (textAt(src, 0, 4) === 'RIFF' && textAt(src, 8, 4) === 'WEBP') return { type: 'image/webp', data: cleanWebp(src) }
  } catch (err) {
    // A length that lies makes a read past the end.
    if (!(err instanceof RangeError)) throw err
  }
  throw invalid()
}

const segment = (marker: number, body: Uint8Array) => join([new Uint8Array([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff]), body])

function cleanJpeg(src: Uint8Array): Uint8Array {
  const view = viewOf(src)
  const head: Uint8Array[] = []
  const rest: Uint8Array[] = []
  let orientation = 1
  let framed = false
  let scanned = false
  let at = 2
  for (;;) {
    if (view.getUint8(at) !== 0xff) throw invalid()
    while (view.getUint8(at) === 0xff) at++
    const marker = view.getUint8(at++)
    if (marker === 0xd9) break
    const length = view.getUint16(at)
    const body = src.subarray(at + 2, at + length)
    if (length < 2 || at + length > src.length) throw invalid()
    at += length
    if (marker === 0xe0) {
      // JFIF without the small picture it may carry. Its other form is only such a picture.
      if (textAt(body, 0, 5) === 'JFIF\0' && body.length >= 14 && !head.length) head.push(segment(marker, join([body.subarray(0, 12), new Uint8Array(2)])))
    } else if (marker === 0xe1) {
      if (orientation === 1) orientation = orientationOf(body)
    } else if (marker === 0xe2) {
      if (textAt(body, 0, 12) === 'ICC_PROFILE\0') rest.push(segment(marker, body))
    } else if (marker === 0xee) {
      // Says how the colours are stored.
      if (textAt(body, 0, 5) === 'Adobe' && body.length >= 12) rest.push(segment(marker, body.subarray(0, 12)))
    } else if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (framed || body.length < 6) throw invalid()
      framed = true
      const size = viewOf(body)
      checkSize(size.getUint16(3), size.getUint16(1))
      rest.push(segment(marker, body))
    } else if (marker === 0xc4 || marker === 0xdb || marker === 0xdd) {
      rest.push(segment(marker, body))
    } else if (marker === 0xda) {
      if (!framed) throw invalid()
      scanned = true
      const start = at
      // The scan goes on to the next marker: 0xff is followed by 0 in data, and by 0xd0 to 0xd7 at a restart.
      for (;;) {
        at = src.indexOf(0xff, at)
        if (at < 0) throw invalid()
        const next = view.getUint8(at + 1)
        if (next !== 0 && (next < 0xd0 || next > 0xd7)) break
        at += 2
      }
      rest.push(segment(marker, body), src.subarray(start, at))
    } else if (marker !== 0xfe && (marker < 0xe0 || marker > 0xef)) {
      throw invalid()
    }
  }
  // What follows the end of the picture (a motion photo's film, a second picture) is dropped.
  if (!scanned) throw invalid()
  if (orientation > 1) head.push(segment(0xe1, join([ascii('Exif\0\0MM\0*\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0'), new Uint8Array([orientation, 0, 0, 0, 0, 0, 0])])))
  return join([new Uint8Array([0xff, 0xd8]), ...head, ...rest, new Uint8Array([0xff, 0xd9])])
}

/** Which way up an EXIF segment says the picture is, 1 to 8. 1 when it doesn't say. */
function orientationOf(body: Uint8Array): number {
  if (textAt(body, 0, 6) !== 'Exif\0\0') return 1
  try {
    const tiff = viewOf(body.subarray(6))
    const little = tiff.getUint16(0) === 0x4949
    const ifd = tiff.getUint32(4, little)
    for (let i = 0; i < tiff.getUint16(ifd, little); i++) {
      const tag = ifd + 2 + i * 12
      if (tiff.getUint16(tag, little) !== 0x0112) continue
      const value = tiff.getUint16(tag + 8, little)
      return value >= 1 && value <= 8 ? value : 1
    }
  } catch (err) {
    if (!(err instanceof RangeError)) throw err
  }
  return 1
}

const PNG = '\x89PNG\r\n\x1a\n'
// The picture, its colours and its density. An animation shows its first frame.
const PNG_KEPT = ['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'cHRM', 'gAMA', 'iCCP', 'sBIT', 'sRGB', 'cICP', 'pHYs']

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n
})
export function crc32(bytes: Uint8Array): number {
  let crc = -1
  for (let i = 0; i < bytes.length; i++) crc = CRC[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}

function cleanPng(src: Uint8Array): Uint8Array {
  const view = viewOf(src)
  const out = [src.subarray(0, 8)]
  let drawn = false
  for (let at = 8, first = true; ; first = false) {
    const length = view.getUint32(at)
    const end = at + 12 + length
    const type = textAt(src, at + 4, 4)
    if (view.getUint32(end - 4) !== crc32(src.subarray(at + 4, end - 4)) || (type === 'IHDR') !== first) throw invalid()
    if (first) {
      if (length !== 13) throw invalid()
      checkSize(view.getUint32(at + 8), view.getUint32(at + 12))
    }
    // A capital first letter marks a part no reader may skip.
    if (!PNG_KEPT.includes(type) && /^[^a-z]/.test(type)) throw invalid()
    if (PNG_KEPT.includes(type)) out.push(src.subarray(at, end))
    drawn ||= type === 'IDAT'
    at = end
    if (type === 'IEND') break
  }
  if (!drawn) throw invalid()
  return join(out)
}

function cleanWebp(src: Uint8Array): Uint8Array {
  const view = viewOf(src)
  const end = 8 + view.getUint32(4, true)
  if (end > src.length) throw invalid()
  const out: Uint8Array[] = []
  let canvas: [number, number] | undefined
  let drawn = false
  for (let at = 12; at < end; ) {
    const type = textAt(src, at, 4)
    const length = view.getUint32(at + 4, true)
    const next = at + 8 + length + (length % 2)
    if (next > end) throw invalid()
    const body = src.subarray(at + 8, at + 8 + length)
    const data = viewOf(body)
    if (type === 'VP8X') {
      if (at !== 12 || length !== 10) throw invalid()
      // Alpha and a colour profile stay, EXIF, XMP and an animation don't.
      const head = src.slice(at, next)
      head[8]! &= 0x30
      canvas = [1 + (data.getUint32(3, true) >>> 8), 1 + (data.getUint32(6, true) >>> 8)]
      checkSize(...canvas)
      out.push(head)
    } else if (type === 'VP8 ' || type === 'VP8L') {
      if (drawn) throw invalid()
      drawn = true
      const size = type === 'VP8 ' ? lossySize(data) : losslessSize(data)
      checkSize(...size)
      if (canvas && (canvas[0] !== size[0] || canvas[1] !== size[1])) throw invalid()
      out.push(src.subarray(at, next))
    } else if (type === 'ALPH' || type === 'ICCP') {
      if (!canvas) throw invalid()
      out.push(src.subarray(at, next))
    } else if (type === 'ANIM' || type === 'ANMF') {
      throw invalid()
    }
    at = next
  }
  if (!drawn) throw invalid()
  const body = join(out)
  const head = new Uint8Array(12)
  head.set(ascii('RIFF'))
  viewOf(head).setUint32(4, body.length + 4, true)
  head.set(ascii('WEBP'), 8)
  return join([head, body])
}

function lossySize(data: DataView): [number, number] {
  if (data.getUint8(0) & 1 || data.getUint8(3) !== 0x9d || data.getUint16(4) !== 0x012a) throw invalid()
  return [data.getUint16(6, true) & 0x3fff, data.getUint16(8, true) & 0x3fff]
}
function losslessSize(data: DataView): [number, number] {
  if (data.getUint8(0) !== 0x2f) throw invalid()
  const bits = data.getUint32(1, true)
  return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)]
}

/** Drops a photo's picture. The caller sees to the exercise that names it. */
export function deletePhoto(ctx: Ctx, photoId: string): void {
  ctx.db.run('DELETE FROM exercise_photos WHERE id = ?', photoId)
}

/** Replaces the photo of one of the user's exercises. Every upload has an id of its own, so a client keeps one for good. */
export function setPhoto(ctx: Ctx, uid: number, exerciseId: number, src: Uint8Array): void {
  const { type, data } = cleanPhoto(src)
  if (data.length > MAX_STORED) throw new ApiError('PHOTO_TOO_LARGE')
  const id = crypto.randomUUID().replaceAll('-', '')
  ctx.db.tx(() => {
    const { photo_id: old } = ownExercise(ctx, uid, exerciseId)
    ctx.db.run('INSERT INTO exercise_photos (id, user_id, type, data) VALUES (?, ?, ?, ?)', id, uid, type, data)
    ctx.db.run('UPDATE exercises SET photo_id = ? WHERE id = ?', id, exerciseId)
    if (old) deletePhoto(ctx, old)
  })
}

/** Takes the photo off an exercise. One without a photo stays as it is. */
export function clearPhoto(ctx: Ctx, uid: number, exerciseId: number): void {
  ctx.db.tx(() => {
    const { photo_id } = ownExercise(ctx, uid, exerciseId)
    if (!photo_id) return
    ctx.db.run('UPDATE exercises SET photo_id = NULL WHERE id = ?', exerciseId)
    deletePhoto(ctx, photo_id)
  })
}

/** The photo of the user's own exercise. */
export function getPhoto(ctx: Ctx, uid: number, exerciseId: number): { id: string; type: string; data: Uint8Array } {
  const photo = ctx.db.get<{ id: string; type: string; data: Uint8Array | ArrayBuffer }>(
    'SELECT p.id, p.type, p.data FROM exercises e JOIN exercise_photos p ON p.id = e.photo_id WHERE e.id = ? AND e.owner_user_id = ? AND p.user_id = ?',
    exerciseId, uid, uid,
  )
  if (!photo) throw new ApiError('EXERCISE_NOT_FOUND')
  return { ...photo, data: new Uint8Array(photo.data) }
}
