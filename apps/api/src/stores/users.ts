import type { Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { toJson, toSql } from '../time.ts'

/** The demo account. Its password is published, so it is never an admin and can't be changed. */
export const DEMO_EMAIL = 'demo@liftjack.local'
export const isDemoEmail = (email: string) => email.toLowerCase() === DEMO_EMAIL

/** An account as the API sends it. */
export type User = { id: number; email: string; is_admin: boolean; has_password: boolean; created_at: string; updated_at: string }
/** What signing in needs besides. Never sent. `passwordHash` is '' for an account made with Google that has set none. */
export type Account = { user: User; passwordHash: string; googleSub: string | null; tokenVersion: number }

type UserRow = { id: number; email: string; is_admin: number; created_at: string; updated_at: string; password_hash: string; google_sub: string | null; token_version: number }
const COLS = 'id, email, is_admin, created_at, updated_at, password_hash, google_sub, token_version'

const accountOf = (r: UserRow): Account => ({
  user: {
    id: r.id, email: r.email, is_admin: r.is_admin === 1 && !isDemoEmail(r.email), has_password: r.password_hash !== '',
    created_at: toJson(r.created_at), updated_at: toJson(r.updated_at),
  },
  passwordHash: r.password_hash,
  googleSub: r.google_sub,
  tokenVersion: r.token_version,
})

export function accountById(ctx: Ctx, uid: number): Account | undefined {
  const row = ctx.db.get<UserRow>(`SELECT ${COLS} FROM users WHERE id = ?`, uid)
  return row && accountOf(row)
}

/** Ignores letter case, as the unique index on the address does. */
export function accountByEmail(ctx: Ctx, email: string): Account | undefined {
  const row = ctx.db.get<UserRow>(`SELECT ${COLS} FROM users WHERE email = ? COLLATE NOCASE`, email)
  return row && accountOf(row)
}

export function accountByGoogle(ctx: Ctx, sub: string): Account | undefined {
  const row = ctx.db.get<UserRow>(`SELECT ${COLS} FROM users WHERE google_sub = ?`, sub)
  return row && accountOf(row)
}

/** Lets the person sign in to this account with Google. The caller has checked that it is theirs. */
export function connectGoogle(ctx: Ctx, uid: number, sub: string): Account {
  ctx.db.run('UPDATE users SET google_sub = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', sub, uid)
  return accountById(ctx, uid)!
}

export function registrationOpen(ctx: Ctx): boolean {
  const mode = ctx.config.registration
  return mode === 'open' || (mode === 'first-user' && !ctx.db.get('SELECT 1 FROM users LIMIT 1'))
}

function refuseTaken(ctx: Ctx, email: string, exceptId = 0) {
  if (ctx.db.get('SELECT 1 FROM users WHERE email = ? COLLATE NOCASE AND id != ?', email, exceptId)) throw new ApiError('EMAIL_TAKEN')
}

/** Adds an account with its settings. The first real one becomes the admin. */
export function createUser(ctx: Ctx, email: string, passwordHash: string, consented: boolean, googleSub: string | null = null): Account {
  return ctx.db.tx(() => {
    // Again, as another registration may have finished while this one's password was hashed.
    if (!registrationOpen(ctx)) throw new ApiError('REGISTRATION_CLOSED')
    refuseTaken(ctx, email)
    const admin = !isDemoEmail(email) && !ctx.db.get('SELECT 1 FROM users WHERE is_admin = 1 AND email != ? COLLATE NOCASE', DEMO_EMAIL)
    const { id } = ctx.db.run(
      'INSERT INTO users (email, password_hash, is_admin, consent_at, google_sub) VALUES (?, ?, ?, ?, ?)',
      email, passwordHash, admin ? 1 : 0, consented ? toSql(ctx.now()) : null, googleSub,
    )
    ctx.db.run('INSERT INTO user_settings (user_id) VALUES (?)', id)
    return accountById(ctx, id)!
  })
}

/**
 * Sets a new password and ends every session, by moving the account's token version on.
 * Only while the hash the caller verified still stands: of two changes at once, one fails.
 */
export function changePassword(ctx: Ctx, uid: number, verifiedHash: string, newHash: string): Account {
  const { changes } = ctx.db.run(
    `UPDATE users SET password_hash = ?, token_version = token_version + 1, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND password_hash = ?`, newHash, uid, verifiedHash)
  if (!changes) throw new ApiError('PASSWORD_CHANGED_ELSEWHERE')
  return accountById(ctx, uid)!
}

/** Moves the account to another address and ends every session. Another letter case is the same identity and ends none. */
export function changeEmail(ctx: Ctx, uid: number, verifiedHash: string, email: string): Account {
  return ctx.db.tx(() => {
    refuseTaken(ctx, email, uid)
    const { changes } = ctx.db.run(
      `UPDATE users SET token_version = token_version + CASE WHEN email = ? COLLATE NOCASE THEN 0 ELSE 1 END,
         email = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND password_hash = ?`, email, email, uid, verifiedHash)
    if (!changes) throw new ApiError('PASSWORD_CHANGED_ELSEWHERE')
    return accountById(ctx, uid)!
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
