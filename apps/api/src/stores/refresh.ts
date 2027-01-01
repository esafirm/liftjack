import type { Ctx } from '../context.ts'
import { newSession } from '../token.ts'
import type { Account } from './users.ts'

/**
 * How long a spent refresh token is still served. A client whose answer was lost, or that was killed
 * before it stored it, retries with the old one when it is next opened, and that is not theft.
 */
const GRACE_SECONDS = 10 * 60
const unix = (ctx: Ctx) => Math.floor(ctx.now().getTime() / 1000)

/** A new pair of tokens. Its refresh half is recorded, so it can be spent, revoked and recognised later. */
export function startSession(ctx: Ctx, { user, tokenVersion }: Account) {
  const s = newSession(ctx, { id: user.id, email: user.email, tokenVersion })
  const now = unix(ctx)
  ctx.db.tx(() => {
    ctx.db.run('DELETE FROM refresh_tokens WHERE expires_at < ?', now)
    ctx.db.run('INSERT INTO refresh_tokens (jti, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)', s.refreshId, user.id, s.refreshExpires, now)
  })
  return { token: s.access, refresh_token: s.refresh }
}

/**
 * Spends a refresh token: 'served' the first time and within the grace, 'reused' after it (somebody
 * holds a copy), 'refused' when it was revoked or is not this user's.
 */
export function spendRefreshToken(ctx: Ctx, jti: string, uid: number): 'served' | 'reused' | 'refused' {
  const row = ctx.db.get<{ used_at: number | null; revoked_at: number | null }>(
    'SELECT used_at, revoked_at FROM refresh_tokens WHERE jti = ? AND user_id = ?', jti, uid)
  if (!row || row.revoked_at !== null) return 'refused'
  const now = unix(ctx)
  if (row.used_at !== null) return now - row.used_at <= GRACE_SECONDS ? 'served' : 'reused'
  ctx.db.run('UPDATE refresh_tokens SET used_at = ? WHERE jti = ?', now, jti)
  return 'served'
}

export function revokeRefreshToken(ctx: Ctx, jti: string, uid: number) {
  ctx.db.run('UPDATE refresh_tokens SET revoked_at = ? WHERE jti = ? AND user_id = ? AND revoked_at IS NULL', unix(ctx), jti, uid)
}
