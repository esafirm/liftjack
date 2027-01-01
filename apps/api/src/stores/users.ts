import type { Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import type { Identity } from '../google.ts'
import { toJson } from '../time.ts'

/** An account as the API sends it. */
export type User = { id: number; email: string; created_at: string; updated_at: string }
/** What signing in needs besides. Never sent. */
export type Account = { user: User; googleSub: string | null; tokenVersion: number }

type UserRow = { id: number; email: string; created_at: string; updated_at: string; google_sub: string | null; token_version: number }
const COLS = 'id, email, created_at, updated_at, google_sub, token_version'

const accountOf = (r: UserRow): Account => ({
  user: {
    id: r.id, email: r.email,
    created_at: toJson(r.created_at), updated_at: toJson(r.updated_at),
  },
  googleSub: r.google_sub,
  tokenVersion: r.token_version,
})

export function accountById(ctx: Ctx, uid: number): Account | undefined {
  const row = ctx.db.get<UserRow>(`SELECT ${COLS} FROM users WHERE id = ?`, uid)
  return row && accountOf(row)
}

export function registrationOpen(ctx: Ctx): boolean {
  const mode = ctx.config.registration
  return mode === 'open' || (mode === 'first-user' && !ctx.db.get('SELECT 1 FROM users LIMIT 1'))
}

/**
 * The account of this person at Google, a new one if they have none. Its address follows Google's, which has
 * checked that it is theirs. So an account with that address and no Google yet is theirs too.
 */
export function signInWithGoogle(ctx: Ctx, { sub, email }: Identity): Account {
  const { db } = ctx
  return db.tx(() => {
    const known = db.get<{ id: number }>('SELECT id FROM users WHERE google_sub = ?', sub)
    const same = db.get<{ id: number; google_sub: string | null }>('SELECT id, google_sub FROM users WHERE email = ? COLLATE NOCASE', email)
    if (known) {
      // Another account can still have the address, from before its owner changed theirs at Google.
      if (!same || same.id === known.id) db.run('UPDATE users SET email = ? WHERE id = ? AND email != ?', email, known.id, email)
      return accountById(ctx, known.id)!
    }
    if (same) {
      if (same.google_sub) throw new ApiError('EMAIL_TAKEN')
      db.run('UPDATE users SET google_sub = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', sub, same.id)
      return accountById(ctx, same.id)!
    }
    if (!registrationOpen(ctx)) throw new ApiError('REGISTRATION_CLOSED')
    const { id } = db.run('INSERT INTO users (email, google_sub) VALUES (?, ?)', email, sub)
    db.run('INSERT INTO user_settings (user_id) VALUES (?)', id)
    return accountById(ctx, id)!
  })
}

export function endSessions(ctx: Ctx, uid: number) {
  ctx.db.run('UPDATE users SET token_version = token_version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?', uid)
}

/** Removes the account. Everything it owns goes with it through the foreign keys, its photos too. */
export function deleteUser(ctx: Ctx, uid: number) {
  ctx.db.tx(() => {
    ctx.db.run('DELETE FROM users WHERE id = ?', uid)
    // Custom exercises have no foreign key to users. After the cascade, which took the rows that used them.
    ctx.db.run(
      `DELETE FROM exercises WHERE owner_user_id = ?
         AND NOT EXISTS (SELECT 1 FROM workout_exercises we WHERE we.exercise_id = exercises.id)
         AND id NOT IN (SELECT exercise_id FROM program_exercises)`, uid)
  })
}
