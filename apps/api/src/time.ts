import type { Ctx } from './context.ts'
import { ApiError, type CodeId } from './errors.ts'

/**
 * Instants are stored as UTC 'YYYY-MM-DD HH:MM:SS', what CURRENT_TIMESTAMP writes, so SQL compares
 * and groups them as text. The API speaks RFC 3339. Calendar days are 'YYYY-MM-DD'.
 */
export const toSql = (at: Date) => at.toISOString().slice(0, 19).replace('T', ' ')
export const fromSql = (s: string) => new Date(s.replace(' ', 'T') + 'Z')
/** A stored instant as the API sends it. */
export const toJson = (s: string) => s.replace(' ', 'T') + 'Z'

/** An RFC 3339 instant of a request, or undefined when it isn't one. */
export function parseInstant(s: string): Date | undefined {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(s)) return
  // Date rolls 30 February over to March.
  if (!isDay(s.slice(0, 10))) return
  const at = new Date(s)
  return Number.isNaN(at.getTime()) ? undefined : at
}

export function isDay(s: string): boolean {
  if (!/^\d{4}-\d\d-\d\d$/.test(s)) return false
  const at = new Date(s + 'T00:00:00Z')
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === s
}
export const addDays = (day: string, n: number) => new Date(Date.parse(day + 'T00:00:00Z') + n * 86_400_000).toISOString().slice(0, 10)

/** Minutes east of UTC in `zone` at `at`. Throws a RangeError for an unknown zone. */
export function offsetMinutes(zone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone || 'UTC', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(at)
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const local = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second'))
  return Math.trunc((local - Math.floor(at.getTime() / 1000) * 1000) / 60_000)
}
export function isZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone || 'UTC' })
    return true
  } catch {
    return false
  }
}
export const dayIn = (zone: string, at: Date) => new Date(at.getTime() + offsetMinutes(zone, at) * 60_000).toISOString().slice(0, 10)

/** The account's zone, UTC when it has none or an unknown one. */
export function zoneOf(ctx: Ctx, uid: number): string {
  const zone = ctx.db.get<{ timezone: string }>('SELECT timezone FROM user_settings WHERE user_id = ?', uid)?.timezone ?? 'UTC'
  return isZone(zone) ? zone || 'UTC' : 'UTC'
}
export const todayOf = (ctx: Ctx, uid: number) => dayIn(zoneOf(ctx, uid), ctx.now())

/** The day a write belongs to: the one the client sent, else the account's day at `at`. */
export function resolveDay(ctx: Ctx, uid: number, supplied: string, at: Date, code: CodeId = 'INVALID_LOGGED_ON'): string {
  if (!supplied) return dayIn(zoneOf(ctx, uid), at)
  if (!isDay(supplied)) throw new ApiError(code)
  return supplied
}
/** The day a read asks about: today when it names none. */
export function resolveQueryDay(ctx: Ctx, uid: number, supplied: string | undefined, code: CodeId = 'INVALID_DATE'): string {
  if (!supplied) return todayOf(ctx, uid)
  if (!isDay(supplied)) throw new ApiError(code)
  return supplied
}
export const daysAgo = (ctx: Ctx, uid: number, days: number) => addDays(todayOf(ctx, uid), -days)
