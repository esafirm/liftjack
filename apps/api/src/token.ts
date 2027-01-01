import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Ctx } from './context.ts'

export type Claims = { user_id: number; email: string; type: 'access' | 'refresh'; ver?: number; jti?: string; exp: number; iat: number }
const REFRESH_LIFE = 30 * 24 * 3600

const b64 = (s: string) => Buffer.from(s).toString('base64url')
const HEADER = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
const mac = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest()

/** Claims only this server can have written. `type` keeps one kind from passing for another. */
export function sign<T extends { type: string; exp: number }>(secret: string, claims: T) {
  const data = `${HEADER}.${b64(JSON.stringify(claims))}`
  return `${data}.${mac(secret, data).toString('base64url')}`
}

/** An access token and a refresh token. Record `refreshId` (stores/refresh) before handing them out. */
export function newSession(ctx: Ctx, user: { id: number; email: string; tokenVersion: number }) {
  const iat = Math.floor(ctx.now().getTime() / 1000)
  const claims = { user_id: user.id, email: user.email, ver: Math.max(1, user.tokenVersion), iat }
  const refreshId = randomBytes(16).toString('hex')
  const refreshExpires = iat + REFRESH_LIFE
  return {
    access: sign(ctx.config.jwtSecret, { ...claims, type: 'access', exp: iat + ctx.config.jwtExpiry }),
    refresh: sign(ctx.config.jwtSecret, { ...claims, type: 'refresh', jti: refreshId, exp: refreshExpires }),
    refreshId,
    /** Unix seconds. */
    refreshExpires,
  }
}

/** The claims of a genuine token that hasn't expired, else undefined. */
export function readToken<T extends { exp: number } = Claims>(ctx: Ctx, token: string): T | undefined {
  const [head, body, signature, ...rest] = token.split('.')
  if (!head || !body || !signature || rest.length) return
  const given = Buffer.from(signature, 'base64url')
  const wanted = mac(ctx.config.jwtSecret, `${head}.${body}`)
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return
  try {
    if (JSON.parse(Buffer.from(head, 'base64url').toString()).alg !== 'HS256') return
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString()) as T
    return claims.exp > ctx.now().getTime() / 1000 ? claims : undefined
  } catch {
    return
  }
}
