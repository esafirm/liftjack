import type { MiddlewareHandler } from 'hono'
import type { AppEnv } from './context.ts'
import { ApiError } from './errors.ts'

/** A token bucket per key, in the Durable Object's memory. The least recently seen key goes when it is full. */
export class Limiter {
  private buckets = new Map<string, { tokens: number; last: number }>()
  constructor(private perMinute: number, private burst: number, private now: () => Date, private maxKeys = 10_000) {}

  private bucket(key: string) {
    const now = this.now().getTime()
    const b = this.buckets.get(key) ?? { tokens: this.burst, last: now }
    b.tokens = Math.min(this.burst, b.tokens + ((now - b.last) / 60_000) * this.perMinute)
    b.last = now
    this.buckets.delete(key)
    if (this.buckets.size >= this.maxKeys) this.buckets.delete(this.buckets.keys().next().value!)
    this.buckets.set(key, b)
    return b
  }
  /** Spends a token, or throws the 429 that says how long to wait. */
  spend(key: string) {
    const b = this.bucket(key)
    if (b.tokens >= 1) {
      b.tokens--
      return
    }
    const wait = Math.max(1, Math.ceil(((1 - b.tokens) / this.perMinute) * 60))
    throw new ApiError('RATE_LIMITED', {}, { headers: { 'Retry-After': String(wait) } })
  }
  refund(key: string) {
    const b = this.buckets.get(key)
    if (b) b.tokens = Math.min(this.burst, b.tokens + 1)
  }
}

/** The caller's address. Cloudflare sets the header itself, so a client can't choose it. */
export const addressOf = (headers: { header(name: string): string | undefined }) => headers.header('CF-Connecting-IP') ?? 'local'

export const limitByAddress = (limiter: Limiter): MiddlewareHandler<AppEnv> => async (c, next) => {
  limiter.spend(addressOf(c.req))
  await next()
}
