import type { Ctx } from '../context.ts'
import { toSql } from '../time.ts'
import { setCount, wallText, type Workout } from '../importer/parse.ts'
import type { Candidate } from '../importer/match.ts'
import { createCustomExercise, checkTaxonomy, normalizeCustom, type CustomExerciseInput } from './custom-exercises.ts'
import { normaliseSupersets } from './supersets.ts'

/** What an import may point at: the catalog as the app lists it, and the user's own that aren't archived. */
export const importCandidates = (ctx: Ctx, uid: number): Candidate[] =>
  ctx.db.all<Omit<Candidate, 'custom'> & { custom: number }>(
    `SELECT id, name, COALESCE(slug, '') AS slug, equipment, owner_user_id IS NOT NULL AS custom FROM exercises
     WHERE (owner_user_id IS NULL AND upstream_missing_at IS NULL) OR (owner_user_id = ? AND archived_at IS NULL)
     ORDER BY id`, uid,
  ).map((c) => ({ ...c, custom: c.custom === 1 }))

/** The user's own exercise of that name, or a new one. The caller runs all of a file's in one transaction. */
export function customFor(ctx: Ctx, uid: number, input: CustomExerciseInput): { id: number; created: boolean } {
  checkTaxonomy(input)
  const name = normalizeCustom(input).name.toLowerCase()
  const own = ctx.db.all<{ id: number; name: string }>('SELECT id, name FROM exercises WHERE owner_user_id = ? AND archived_at IS NULL', uid)
  const same = own.find((e) => e.name.toLowerCase() === name)
  return same ? { id: same.id, created: false } : createCustomExercise(ctx, uid, input)
}

/** A workout of a file, ready to store: `start` is the instant, `offset` the minutes east of UTC there. */
export type ReadyWorkout = Omit<Workout, 'offset'> & { key: string; start: number; offset: number }

const second = (ms: number) => wallText(ms).replace('T', ' ')

/**
 * What the user already has, read once so that thousands of workouts are checked without a query
 * each. A workout is held under its import key, and under its name with the second it started and with
 * its own local clock. The last is what an export writes, and it holds when the account's zone is not
 * the one the workout happened in.
 */
export class Held {
  private keys = new Set<string>()
  private moves = new Set<string>()

  constructor(ctx: Ctx, uid: number) {
    const rows = ctx.db.all<{ name: string; utc: string; local: string | null; import_key: string | null }>(
      `SELECT name, started_at AS utc, datetime(started_at, COALESCE(tz_offset_minutes, 0) || ' minutes') AS local, import_key
       FROM workouts WHERE user_id = ?`, uid,
    )
    for (const r of rows) {
      this.moves.add(`${r.name}\0${r.utc}`)
      if (r.local) this.moves.add(`${r.name}\0${r.local}`)
      if (r.import_key) this.keys.add(r.import_key)
    }
  }
  has(w: ReadyWorkout) {
    return this.keys.has(w.key) || this.moves.has(`${w.title}\0${second(w.start)}`) || this.moves.has(`${w.title}\0${second(w.wall)}`)
  }
  hasKey(key: string) {
    return this.keys.has(key)
  }
  add(w: ReadyWorkout) {
    this.keys.add(w.key)
    this.moves.add(`${w.title}\0${second(w.start)}`)
    this.moves.add(`${w.title}\0${second(w.wall)}`)
  }
}

/** Sets per transaction. Small enough that other requests get their turn in a long import. */
const BATCH_SETS = 2000

/** The workouts in groups that are each stored in one transaction. */
export function batches(workouts: readonly ReadyWorkout[]): ReadyWorkout[][] {
  const out: ReadyWorkout[][] = []
  let size = Infinity
  for (const w of workouts) {
    const rows = setCount(w) + w.exercises.length + 1
    if (size + rows > BATCH_SETS) {
      out.push([])
      size = 0
    }
    out.at(-1)!.push(w)
    size += rows
  }
  return out
}

/** SQLite in a Durable Object takes values up to 2 MB, and a character can be 3 bytes. */
const MAX_JSON = 500_000

/**
 * Inserts rows of one shape in order and gives their ids. The rows travel as one JSON value, so
 * thousands go in one statement although it takes only 100 parameters.
 */
function insertRows(ctx: Ctx, table: string, columns: readonly string[], rows: readonly unknown[][]): number[] {
  const sql = `INSERT INTO ${table} (${columns.join(', ')})
    SELECT ${columns.map((_, i) => `value ->> ${i}`).join(', ')} FROM json_each(?) ORDER BY key`
  const ids: number[] = []
  let part: string[] = []
  let size = 0
  const flush = () => {
    if (!part.length) return
    // AUTOINCREMENT gives the rows of one statement ids in a row.
    const last = ctx.db.run(sql, `[${part.join()}]`).id
    for (let i = part.length - 1; i >= 0; i--) ids.push(last - i)
    part = []
    size = 0
  }
  for (const row of rows) {
    const json = JSON.stringify(row)
    if (size + json.length > MAX_JSON) flush()
    part.push(json)
    size += json.length + 1
  }
  flush()
  return ids
}

/**
 * Stores workouts in one transaction and says how many. One whose key is there already is left out:
 * another import of the same file may have run since `Held` was read.
 *
 * This writes the rows itself instead of calling createWorkout, which takes a statement or more per
 * exercise and none of whose checks is needed: the exercises are resolved once for the file, and the
 * importer holds every value to the same limits. An import also has no progression to work out.
 */
export function storeWorkouts(ctx: Ctx, uid: number, given: readonly ReadyWorkout[], exerciseId: (name: string) => number): number {
  return ctx.db.tx(() => {
    const there = new Set(
      ctx.db.all<{ import_key: string }>(
        'SELECT import_key FROM workouts WHERE user_id = ? AND import_key IN (SELECT value FROM json_each(?))', uid, JSON.stringify(given.map((w) => w.key)),
      ).map((r) => r.import_key),
    )
    const workouts = given.filter((w) => !there.has(w.key))
    const now = toSql(ctx.now())
    const workoutIds = insertRows(
      ctx, 'workouts', ['user_id', 'name', 'notes', 'duration', 'started_at', 'tz_offset_minutes', 'import_key', 'created_at'],
      workouts.map((w) => [uid, w.title, w.notes, w.duration, second(w.start), w.offset, w.key, now]),
    )
    const exercises = workouts.flatMap((w, i) => {
      const groups = normaliseSupersets(w.exercises.map((e) => e.superset || null))
      return w.exercises.map((e, j) => ({ row: [workoutIds[i], exerciseId(e.name), j, e.notes, 0, groups[j]], sets: e.sets }))
    })
    const rowIds = insertRows(
      ctx, 'workout_exercises', ['workout_id', 'exercise_id', 'order_index', 'notes', 'rest_seconds', 'superset_group'], exercises.map((e) => e.row),
    )
    insertRows(
      ctx, 'sets', ['workout_exercise_id', 'set_number', 'reps', 'weight', 'duration', 'distance', 'rpe', 'is_warmup'],
      exercises.flatMap((e, i) => e.sets.map((s, j) => [rowIds[i], j + 1, s.reps, s.weight, s.seconds, s.distance, s.rpe, s.warmup ? 1 : 0])),
    )
    return workouts.length
  })
}
