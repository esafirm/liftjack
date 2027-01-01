import type { Ctx } from '../context.ts'
import type { SqlValue } from '../db.ts'
import { ApiError } from '../errors.ts'
import { daysAgo, toJson } from '../time.ts'

export type WeightLog = {
  id: number
  user_id: number
  /** In the unit the person uses. */
  weight: number
  notes?: string
  logged_at: string
  /** The calendar day it is filed under. Every filter and order goes by it, so no answer moves with a time zone. */
  logged_on: string
  created_at: string
  client_id?: string
}
/** `loggedAt` is a stored instant. */
export type WeightInput = { weight: number; notes: string; loggedAt: string; day: string }

const COLS = 'id, user_id, weight, notes, logged_at, logged_on, created_at, client_id'
type Row = Omit<WeightLog, 'notes' | 'client_id'> & { notes: string; client_id: string | null }

const logOf = ({ notes, client_id, ...r }: Row): WeightLog => ({
  ...r, ...(notes && { notes }), logged_at: toJson(r.logged_at), created_at: toJson(r.created_at), ...(client_id && { client_id }),
})

/** Newest day first. Without `limit`, all of them. */
export function weightLogs(ctx: Ctx, uid: number, f: { from?: string; to?: string; limit?: number; offset?: number }): WeightLog[] {
  const params: SqlValue[] = [uid]
  let where = 'user_id = ?'
  if (f.from) {
    where += ' AND logged_on >= ?'
    params.push(f.from)
  }
  if (f.to) {
    where += ' AND logged_on <= ?'
    params.push(f.to)
  }
  return ctx.db.all<Row>(
    `SELECT ${COLS} FROM weight_logs WHERE ${where} ORDER BY logged_on DESC, logged_at DESC, id DESC LIMIT ? OFFSET ?`,
    ...params, f.limit ?? -1, f.offset ?? 0,
  ).map(logOf)
}

export function weightLog(ctx: Ctx, uid: number, id: number): WeightLog {
  const row = ctx.db.get<Row>(`SELECT ${COLS} FROM weight_logs WHERE id = ? AND user_id = ?`, id, uid)
  if (!row) throw new ApiError('ENTRY_NOT_FOUND')
  return logOf(row)
}

/** Remembers the client_ids of rows that are about to go, so a late retry of their save can't bring them back. */
function forget(ctx: Ctx, where: string, ...params: SqlValue[]) {
  ctx.db.run(
    `INSERT OR IGNORE INTO deleted_log_client_ids (user_id, client_id)
     SELECT user_id, client_id FROM weight_logs WHERE client_id IS NOT NULL AND ${where}`, ...params)
}

/**
 * Saves the day's one entry, over the one it has unless `ask` is set. `created` is false when `clientId`
 * was saved before: that entry comes back as it is, so a save whose answer was lost can be sent again.
 */
export function logWeight(ctx: Ctx, uid: number, w: WeightInput, clientId: string, ask: boolean): { log: WeightLog; created: boolean } {
  return ctx.db.tx(() => {
    if (clientId) {
      const saved = ctx.db.get<{ id: number }>('SELECT id FROM weight_logs WHERE user_id = ? AND client_id = ?', uid, clientId)
      if (saved) return { log: weightLog(ctx, uid, saved.id), created: false }
      if (ctx.db.get('SELECT 1 FROM deleted_log_client_ids WHERE user_id = ? AND client_id = ?', uid, clientId)) throw new ApiError('ENTRY_DELETED')
    }
    const held = ctx.db.get<{ id: number; weight: number }>(
      'SELECT id, weight FROM weight_logs WHERE user_id = ? AND logged_on = ? ORDER BY id DESC LIMIT 1', uid, w.day)
    if (!held) {
      const { id } = ctx.db.run(
        'INSERT INTO weight_logs (user_id, weight, notes, logged_at, logged_on, client_id) VALUES (?, ?, ?, ?, ?, ?)',
        uid, w.weight, w.notes, w.loggedAt, w.day, clientId || null)
      return { log: weightLog(ctx, uid, id), created: true }
    }
    if (ask) throw dayTaken(held)
    forget(ctx, 'id = ?', held.id)
    ctx.db.run(
      'UPDATE weight_logs SET weight = ?, notes = ?, logged_at = ?, client_id = ? WHERE id = ?',
      w.weight, w.notes, w.loggedAt, clientId || null, held.id)
    return { log: weightLog(ctx, uid, held.id), created: true }
  })
}

const dayTaken = (held: { id: number; weight: number }) =>
  new ApiError('WEIGHT_DAY_TAKEN', { existing_id: held.id, existing_weight: held.weight })

/** Changes an entry. One that the day it moves to already had is dropped, as a day keeps a single entry. */
export function changeWeight(ctx: Ctx, uid: number, id: number, w: WeightInput): WeightLog {
  return ctx.db.tx(() => {
    const { changes } = ctx.db.run(
      'UPDATE weight_logs SET weight = ?, notes = ?, logged_at = ?, logged_on = ? WHERE id = ? AND user_id = ?',
      w.weight, w.notes, w.loggedAt, w.day, id, uid)
    if (!changes) throw new ApiError('ENTRY_NOT_FOUND')
    const others = 'user_id = ? AND logged_on = ? AND id != ?'
    forget(ctx, others, uid, w.day, id)
    ctx.db.run(`DELETE FROM weight_logs WHERE ${others}`, uid, w.day, id)
    return weightLog(ctx, uid, id)
  })
}

export function deleteWeight(ctx: Ctx, uid: number, id: number) {
  ctx.db.tx(() => {
    forget(ctx, 'id = ? AND user_id = ?', id, uid)
    if (!ctx.db.run('DELETE FROM weight_logs WHERE id = ? AND user_id = ?', id, uid).changes) throw new ApiError('ENTRY_NOT_FOUND')
  })
}

export function weightStats(ctx: Ctx, uid: number) {
  const all = ctx.db.get<{ min: number | null; max: number | null; avg: number | null; n: number }>(
    'SELECT MIN(weight) AS min, MAX(weight) AS max, AVG(weight) AS avg, COUNT(*) AS n FROM weight_logs WHERE user_id = ?', uid)!
  /** The first or the last weight on or after a day. */
  const end = (order: 'ASC' | 'DESC', since: string) => ctx.db.get<{ weight: number }>(
    `SELECT weight FROM weight_logs WHERE user_id = ? AND logged_on >= ? ORDER BY logged_on ${order}, logged_at ${order}, id ${order} LIMIT 1`,
    uid, since)?.weight
  const latest = end('DESC', '')
  // The newest entry is the newest of every window it is in, and with none in it there is no change.
  const change = (days: number) => {
    const first = end('ASC', daysAgo(ctx, uid, days))
    return first === undefined || latest === undefined ? 0 : latest - first
  }
  return {
    latest: latest ?? 0, starting: end('ASC', '') ?? 0, min: all.min ?? 0, max: all.max ?? 0, avg: all.avg ?? 0,
    total_entries: all.n, change_7d: change(7), change_30d: change(30),
  }
}
