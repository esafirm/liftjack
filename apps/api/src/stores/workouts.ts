import type { Ctx } from '../context.ts'
import { chunks, marks, type SqlValue } from '../db.ts'
import { ApiError } from '../errors.ts'
import { fromSql, offsetMinutes, parseInstant, toJson, toSql, zoneOf } from '../time.ts'
import { localized } from './exercises.ts'
import { carrySupersets, normaliseSupersets, type Group } from './supersets.ts'
import { resolvedTrackingType } from './tracking-type.ts'

export type WorkoutSetInput = {
  reps?: number
  /** lbs */
  weight?: number
  /** seconds */
  duration?: number
  /** meters */
  distance?: number
  rpe?: number
  is_warmup?: boolean
  /** The routine set this one was logged for. */
  program_set_id?: number
}
export type WorkoutExerciseInput = {
  exercise_id: number
  notes?: string
  rest_seconds?: number
  superset_group?: number | null
  sets?: WorkoutSetInput[]
}
/** The body of `POST /workouts`. Rows are stored in list order, whatever numbers a client sends. */
export type WorkoutInput = {
  name: string
  notes?: string
  /** seconds */
  duration?: number
  /** RFC 3339. Now when missing. */
  started_at?: string
  /** Minutes east of UTC where it happened. The account's zone at that instant when missing. */
  tz_offset_minutes?: number
  client_id?: string
  program_id?: number
  program_day_id?: number
  exercises?: WorkoutExerciseInput[]
}

/** Reads an instant of a request: undefined when it was left out. Go's zero time counts as left out. */
export function startOf(started_at: string | undefined): string | undefined {
  if (started_at === undefined) return
  const at = parseInstant(started_at)
  if (!at) throw new ApiError('BODY_UNREADABLE')
  return at.getTime() === Date.parse('0001-01-01T00:00:00Z') ? undefined : toSql(at)
}

/** The workout a client already saved under this id. Throws when it was saved and then deleted. */
export function savedUnder(ctx: Ctx, uid: number, clientId: string | undefined): number | undefined {
  if (!clientId) return
  const saved = ctx.db.get<{ id: number }>('SELECT id FROM workouts WHERE user_id = ? AND client_id = ?', uid, clientId)
  if (saved) return saved.id
  // A late retry must not bring back what the user deleted since.
  if (ctx.db.get('SELECT 1 FROM deleted_workout_client_ids WHERE user_id = ? AND client_id = ?', uid, clientId)) throw new ApiError('WORKOUT_DELETED')
}

/**
 * Stores a workout. `created` is false when its `client_id` names one that is already there, which
 * is left as it is, so a retry after a lost response is harmless. Exercises must exist and be the
 * user's to log (UNKNOWN_EXERCISES), and a merged one is stored as the one it was merged into.
 */
export function createWorkout(ctx: Ctx, uid: number, input: WorkoutInput): { id: number; created: boolean } {
  return ctx.db.tx(() => {
    const saved = savedUnder(ctx, uid, input.client_id)
    if (saved !== undefined) return { id: saved, created: false }
    const exercises = resolveExercises(ctx, uid, input.exercises ?? [])
    const startedAt = startOf(input.started_at) ?? toSql(ctx.now())
    const { id } = ctx.db.run(
      `INSERT INTO workouts (user_id, name, notes, duration, started_at, tz_offset_minutes, program_id, program_day_id, client_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      uid, input.name, input.notes ?? '', input.duration ?? 0, startedAt, input.tz_offset_minutes ?? offsetMinutes(zoneOf(ctx, uid), fromSql(startedAt)),
      input.program_id ?? null, dayOf(ctx, uid, input), input.client_id || null, toSql(ctx.now()),
    )
    insertExercises(ctx, id, exercises)
    return { id, created: true }
  })
}

/**
 * The program day to link, or null. A live session can outlive its day (an edit or a delete of the
 * routine), and that must not fail the save. A rest day is never due, so a link to one would hide
 * the workout from the due-day tracker.
 */
function dayOf(ctx: Ctx, uid: number, { program_id, program_day_id }: WorkoutInput): number | null {
  if (program_id == null || program_day_id == null) return null
  return ctx.db.get<{ id: number }>(
    `SELECT d.id FROM program_days d JOIN programs p ON p.id = d.program_id
     WHERE d.id = ? AND d.program_id = ? AND d.is_rest_day = 0 AND p.user_id = ?`,
    program_day_id, program_id, uid,
  )?.id ?? null
}

/** The rows with each exercise checked, and a merged one replaced by where its history went. */
export function resolveExercises<T extends { exercise_id: number }>(ctx: Ctx, uid: number, rows: readonly T[]): T[] {
  const ids = [...new Set(rows.map((r) => r.exercise_id))]
  if (!ids.length) return []
  // Each id with what it was merged into, and that one's in turn: the last is where its history is now.
  const at = new Map(ctx.db.all<{ start: number; id: number }>(
    `WITH RECURSIVE chain(start, id, next, depth) AS (
       SELECT id, id, merged_into_id, 0 FROM exercises
       WHERE id IN (SELECT value FROM json_each(?)) AND (owner_user_id IS NULL OR owner_user_id = ?)
       UNION ALL
       SELECT c.start, e.id, e.merged_into_id, c.depth + 1 FROM chain c JOIN exercises e ON e.id = c.next WHERE c.depth < 20)
     SELECT start, id FROM chain ORDER BY depth`, JSON.stringify(ids), uid).map((r) => [r.start, r.id]))
  if (at.size < ids.length) throw new ApiError('UNKNOWN_EXERCISES')
  return rows.map((r) => ({ ...r, exercise_id: at.get(r.exercise_id)! }))
}

/** Writes rows of one shape with as few statements as the limit on parameters allows. */
export function insertRows(ctx: Ctx, table: string, columns: readonly string[], rows: readonly SqlValue[][]) {
  const size = Math.floor(100 / columns.length)
  const row = `(${columns.map(() => '?').join(', ')})`
  for (let i = 0; i < rows.length; i += size) {
    const some = rows.slice(i, i + size)
    ctx.db.run(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${some.map(() => row).join(', ')}`, ...some.flat())
  }
}

const SET_COLUMNS = ['workout_exercise_id', 'set_number', 'reps', 'weight', 'duration', 'distance', 'rpe', 'is_warmup']

function insertExercises(ctx: Ctx, workoutId: number, exercises: readonly WorkoutExerciseInput[]) {
  const groups = normaliseSupersets(exercises.map((e) => e.superset_group))
  const sets = exercises.flatMap((e, i) => {
    const { id } = ctx.db.run(
      'INSERT INTO workout_exercises (workout_id, exercise_id, order_index, notes, rest_seconds, superset_group) VALUES (?, ?, ?, ?, ?, ?)',
      workoutId, e.exercise_id, i, e.notes ?? '', e.rest_seconds ?? 0, groups[i]!,
    )
    return (e.sets ?? []).map((s, j) => [id, j + 1, s.reps ?? 0, s.weight ?? 0, s.duration ?? 0, s.distance ?? 0, s.rpe ?? 0, s.is_warmup ? 1 : 0])
  })
  insertRows(ctx, 'sets', SET_COLUMNS, sets)
}

/** An edit, which replaces the exercises and sets. `keepSupersets` is for a client too old to send groups. */
export function updateWorkout(ctx: Ctx, uid: number, id: number, input: WorkoutInput, keepSupersets: boolean) {
  ctx.db.tx(() => {
    if (!ctx.db.get('SELECT 1 FROM workouts WHERE id = ? AND user_id = ?', id, uid)) throw new ApiError('WORKOUT_NOT_FOUND')
    let exercises = resolveExercises(ctx, uid, input.exercises ?? [])
    ctx.db.run('UPDATE workouts SET name = ?, notes = ?, duration = ? WHERE id = ?', input.name, input.notes ?? '', input.duration ?? 0, id)
    const startedAt = startOf(input.started_at)
    // Together or not at all: an offset without its instant would move the workout to another day.
    if (startedAt) {
      ctx.db.run(
        'UPDATE workouts SET started_at = ?, tz_offset_minutes = ? WHERE id = ?',
        startedAt, input.tz_offset_minutes ?? offsetMinutes(zoneOf(ctx, uid), fromSql(startedAt)), id,
      )
    }
    if (keepSupersets) {
      const stored = ctx.db.all<{ exercise_id: number; superset_group: Group }>(
        'SELECT exercise_id, superset_group FROM workout_exercises WHERE workout_id = ? ORDER BY order_index', id)
      const groups = carrySupersets(stored, exercises.map((e) => e.exercise_id))
      exercises = exercises.map((e, i) => ({ ...e, superset_group: groups[i] }))
    }
    ctx.db.run('DELETE FROM workout_exercises WHERE workout_id = ?', id)
    insertExercises(ctx, id, exercises)
  })
}

export function deleteWorkout(ctx: Ctx, uid: number, id: number) {
  ctx.db.tx(() => {
    // Remembers the client's id for it, see savedUnder.
    ctx.db.run(
      `INSERT OR IGNORE INTO deleted_workout_client_ids (user_id, client_id, deleted_at)
       SELECT user_id, client_id, ? FROM workouts WHERE id = ? AND user_id = ? AND client_id IS NOT NULL`, toSql(ctx.now()), id, uid)
    if (!ctx.db.run('DELETE FROM workouts WHERE id = ? AND user_id = ?', id, uid).changes) throw new ApiError('WORKOUT_NOT_FOUND')
  })
}

const WORKOUT = 'id, user_id, name, notes, duration, started_at, tz_offset_minutes, created_at'
type WorkoutRow = {
  id: number; user_id: number; name: string; notes: string; duration: number; started_at: string; tz_offset_minutes: number | null; created_at: string
}

export function listWorkouts(ctx: Ctx, uid: number, page: Page, locale: string) {
  return withExercises(ctx, uid, pageOf<WorkoutRow>(ctx, uid, `SELECT ${WORKOUT} FROM workouts`, 'started_at', page), locale)
}

export function getWorkout(ctx: Ctx, uid: number, id: number, locale: string) {
  const row = ctx.db.get<WorkoutRow>(`SELECT ${WORKOUT} FROM workouts WHERE id = ? AND user_id = ?`, id, uid)
  if (!row) throw new ApiError('WORKOUT_NOT_FOUND')
  return withExercises(ctx, uid, [row], locale)[0]!
}

export type Page = { limit: number; offset: number; q: string }

/** Rows of a list, newest first. */
export function pageOf<T>(ctx: Ctx, uid: number, select: string, by: string, { limit, offset, q }: Page): T[] {
  // Not LIKE: a Durable Object takes patterns of 50 bytes at most.
  const named = q ? 'AND instr(lower(name), ?) > 0' : ''
  return ctx.db.all<T>(
    `${select} WHERE user_id = ? ${named} ORDER BY ${by} DESC, id DESC LIMIT ? OFFSET ?`, uid, ...(q ? [q.toLowerCase()] : []), limit, offset)
}

type SetRow = {
  id: number; workout_exercise_id: number; set_number: number; reps: number; weight: number; duration: number; distance: number; rpe: number; is_warmup: number
}

/** The workouts as the API sends them, their exercises and sets read for all of them at once. */
function withExercises(ctx: Ctx, uid: number, workouts: WorkoutRow[], locale: string) {
  const exercise = exerciseColumns(locale)
  const exercises: (ExerciseRow & { id: number; workout_id: number; order_index: number; notes: string; rest_seconds: number; superset_group: number | null })[] = []
  const sets: SetRow[] = []
  for (const ids of chunks(workouts.map((w) => w.id))) {
    exercises.push(...ctx.db.all<(typeof exercises)[number]>(
      `SELECT we.id, we.workout_id, we.order_index, we.notes, we.rest_seconds, we.superset_group, ${exercise.columns}
       FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id ${exercise.join}
       WHERE we.workout_id IN (${marks(ids.length)}) ORDER BY we.workout_id, we.order_index, we.id`, ...exercise.params(uid), ...ids))
    sets.push(...ctx.db.all<SetRow>(
      `SELECT s.id, s.workout_exercise_id, s.set_number, s.reps, s.weight, s.duration, s.distance, s.rpe, s.is_warmup
       FROM workout_exercises we CROSS JOIN sets s ON s.workout_exercise_id = we.id
       WHERE we.workout_id IN (${marks(ids.length)}) ORDER BY s.workout_exercise_id, s.set_number, s.id`, ...ids))
  }
  const setsOf = groupBy(sets, (s) => s.workout_exercise_id)
  const exercisesOf = groupBy(exercises, (e) => e.workout_id)
  return workouts.map(({ notes, tz_offset_minutes, started_at, created_at, ...w }) => ({
    ...w, started_at: toJson(started_at), created_at: toJson(created_at),
    ...given({ notes }), ...(tz_offset_minutes === null ? {} : { tz_offset_minutes }),
    ...given({
      exercises: (exercisesOf.get(w.id) ?? []).map((e) => ({
        id: e.id, workout_id: e.workout_id, exercise_id: e.exercise_id, order_index: e.order_index, rest_seconds: e.rest_seconds,
        superset_group: e.superset_group, exercise: exerciseOf(e), ...given({ notes: e.notes }),
        ...given({
          sets: (setsOf.get(e.id) ?? []).map((s) => ({
            id: s.id, workout_exercise_id: s.workout_exercise_id, set_number: s.set_number, is_warmup: s.is_warmup !== 0,
            ...given({ reps: s.reps, weight: s.weight, duration: s.duration, distance: s.distance, rpe: s.rpe }),
          })),
        }),
      })),
    }),
  }))
}

/** The fields that aren't zero, '' or empty: the clients read a missing one as that. */
export function given<T extends object>(fields: T): Partial<T> {
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => (Array.isArray(v) ? v.length : v))) as Partial<T>
}

export type ExerciseRow = {
  exercise_id: number; exercise_name: string; muscle_group: string; category: string; equipment: string; image_url: string
  is_custom: number; photo_id: string | null; tracking_type: string; tracking_type_overridden: number
  slug: string | null; secondary_muscles: string
  /** Only where asked for (`withSteps`). */
  instructions?: string
}

/** What a workout or a routine shows of the exercise `e`, in the reader's language and with their tracking type. */
export function exerciseColumns(locale: string, withSteps = false) {
  const text = localized(locale)
  const tracking = resolvedTrackingType()
  return {
    columns: `e.id AS exercise_id, ${text.name} AS exercise_name, e.muscle_group, e.category, e.equipment, e.image_url,
      e.owner_user_id IS NOT NULL AS is_custom, e.photo_id, e.slug, e.secondary_muscles, ${tracking.columns}${withSteps ? `, ${text.instructions} AS instructions` : ''}`,
    join: `${text.join} ${tracking.join}`,
    params: (uid: number): SqlValue[] => [...text.params, uid],
  }
}

export const exerciseOf = (r: ExerciseRow) => ({
  id: r.exercise_id, name: r.exercise_name, muscle_group: r.muscle_group, secondary_muscles: JSON.parse(r.secondary_muscles) as string[], category: r.category, equipment: r.equipment,
  description: '', is_custom: r.is_custom !== 0, archived: false, tracking_type: r.tracking_type,
  ...given({ slug: r.slug, instructions: JSON.parse(r.instructions ?? '[]') as string[], image_url: r.image_url, photo_id: r.photo_id, tracking_type_overridden: r.tracking_type_overridden !== 0 }),
})

/** Rows by the one they belong to, in their order. */
export function groupBy<T>(rows: readonly T[], of: (row: T) => number): Map<number, T[]> {
  const out = new Map<number, T[]>()
  for (const row of rows) {
    const list = out.get(of(row))
    if (list) list.push(row)
    else out.set(of(row), [row])
  }
  return out
}
