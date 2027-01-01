import type { Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { toJson } from '../time.ts'

/** A Durable Object's row holds 2 MB. Less than the 4 MB body the route takes, so say so instead of failing. */
const MAX_BYTES = 1_900_000

export function activeSession(ctx: Ctx, uid: number) {
  const row = ctx.db.get<{ data: string; updated_at: string }>('SELECT data, updated_at FROM active_sessions WHERE user_id = ?', uid)
  return row ? { data: row.data, updated_at: toJson(row.updated_at) } : null
}

export function saveActiveSession(ctx: Ctx, uid: number, data: string) {
  if (Buffer.byteLength(data) > MAX_BYTES) throw new ApiError('BODY_TOO_LARGE')
  ctx.db.run(
    `INSERT INTO active_sessions (user_id, data) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP`, uid, data)
}

export function deleteActiveSession(ctx: Ctx, uid: number) {
  ctx.db.run('DELETE FROM active_sessions WHERE user_id = ?', uid)
}
