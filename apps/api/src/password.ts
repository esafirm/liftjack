import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const N = 32768
const R = 8
const P = 3
const KEY_BYTES = 32

/** The clients measure a new password by the same number, in bytes: an emoji is four of them. */
const MAX_BYTES = 72
export const passwordTooLong = (plain: string) => Buffer.byteLength(plain) > MAX_BYTES

const derive = (plain: string, salt: Buffer, n: number, r: number, p: number, length: number) =>
  new Promise<Buffer>((resolve, reject) => {
    // scrypt needs a little over 128 * N * r bytes, just past Node's default limit.
    scrypt(plain, salt, length, { N: n, r, p, maxmem: 256 * n * r }, (err, key) => (err ? reject(err) : resolve(key)))
  })

/** `scrypt$N$r$p$salt$hash`, salt and hash in base64url, so the cost can change later. */
export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(plain, salt, N, R, P, KEY_BYTES)
  return ['scrypt', N, R, P, salt.toString('base64url'), key.toString('base64url')].join('$')
}

/**
 * Whether `plain` is the password behind `hash`. With no hash (no such account) or an unreadable one it
 * is false after the same work, so the time an answer takes doesn't tell which addresses are registered.
 */
export async function checkPassword(plain: string, hash: string | undefined): Promise<boolean> {
  const [, n, r, p, salt, key] = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([\w-]+)\$([\w-]+)$/.exec(hash ?? '') ?? []
  if (!salt || !key) {
    await derive(plain, Buffer.alloc(16), N, R, P, KEY_BYTES)
    return false
  }
  const wanted = Buffer.from(key, 'base64url')
  const got = await derive(plain, Buffer.from(salt, 'base64url'), Number(n), Number(r), Number(p), wanted.length)
  return timingSafeEqual(got, wanted)
}
