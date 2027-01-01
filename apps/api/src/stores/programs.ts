import type { Ctx } from '../context.ts'
import { chunks, marks } from '../db.ts'
import { ApiError } from '../errors.ts'
import { toJson, toSql } from '../time.ts'
import { carrySupersets, normaliseSupersets, type Group } from './supersets.ts'
import { exerciseColumns, exerciseOf, given, groupBy, insertRows, pageOf, resolveExercises, type ExerciseRow, type Page } from './workouts.ts'

export type ProgramExerciseInput = {
  exercise_id: number
  notes?: string
  rest_seconds?: number
  superset_group?: number | null
  sets?: { set_number?: number; target_reps?: number; target_weight?: number; target_duration?: number; target_distance?: number }[]
}
export type ProgramDayInput = {
  /** The day this one was, in an edit. 0 or missing for a new one. */
  id?: number
  is_rest_day?: boolean
  name?: string
  exercises?: ProgramExerciseInput[]
}
export type ProgramInput = {
  name: string
  notes?: string
  days?: ProgramDayInput[]
  /** The client sends the ids of days it kept, so an edit with none replaced them all. */
  day_ids_known?: boolean
}

type ProgramRow = { id: number; user_id: number; name: string; notes: string; created_at: string }
type DayRow = { id: number; program_id: number; order_index: number; is_rest_day: number; name: string }
type ExerciseOfDay = ExerciseRow & {
  id: number; program_day_id: number; order_index: number; notes: string; rest_seconds: number; superset_group: number | null
}
type SetRow = {
  id: number; program_exercise_id: number; set_number: number; target_reps: number; target_weight: number; target_duration: number; target_distance: number
  suggested_weight: number | null; suggested_reps: number | null; suggested_is_pr: number
}

const PROGRAM = 'SELECT id, user_id, name, notes, created_at FROM programs'

export function listPrograms(ctx: Ctx, uid: number, page: Page, locale: string) {
  return withDays(ctx, uid, pageOf<ProgramRow>(ctx, uid, PROGRAM, 'created_at', page), locale)
}

export function getProgram(ctx: Ctx, uid: number, id: number, locale: string) {
  const row = ctx.db.get<ProgramRow>(`${PROGRAM} WHERE id = ? AND user_id = ?`, id, uid)
  if (!row) throw new ApiError('PROGRAM_NOT_FOUND')
  return withDays(ctx, uid, [row], locale)[0]!
}

/** The programs as the API sends them, everything in them read for all of them at once. */
function withDays(ctx: Ctx, uid: number, programs: ProgramRow[], locale: string) {
  const exercise = exerciseColumns(locale, true)
  const days: DayRow[] = []
  const exercises: ExerciseOfDay[] = []
  const sets: SetRow[] = []
  for (const ids of chunks(programs.map((p) => p.id))) {
    const these = `IN (${marks(ids.length)})`
    days.push(...ctx.db.all<DayRow>(
      `SELECT id, program_id, order_index, is_rest_day, name FROM program_days WHERE program_id ${these} ORDER BY program_id, order_index, id`, ...ids))
    exercises.push(...ctx.db.all<ExerciseOfDay>(
      `SELECT pe.id, pe.program_day_id, pe.order_index, pe.notes, pe.rest_seconds, pe.superset_group, ${exercise.columns}
       FROM program_exercises pe JOIN exercises e ON e.id = pe.exercise_id ${exercise.join}
       WHERE pe.program_id ${these} ORDER BY pe.order_index, pe.id`, ...exercise.params(uid), ...ids))
    sets.push(...ctx.db.all<SetRow>(
      `SELECT s.id, s.program_exercise_id, s.set_number, s.target_reps, s.target_weight, s.target_duration, s.target_distance,
         s.suggested_weight, s.suggested_reps, s.suggested_is_pr
       FROM program_exercises pe CROSS JOIN program_sets s ON s.program_exercise_id = pe.id
       WHERE pe.program_id ${these} ORDER BY s.set_number, s.id`, ...ids))
  }
  const daysOf = groupBy(days, (d) => d.program_id)
  const exercisesOf = groupBy(exercises, (e) => e.program_day_id)
  const setsOf = groupBy(sets, (s) => s.program_exercise_id)
  const due = currentDays(ctx, uid, daysOf)
  return programs.map((p) => ({
    ...p,
    created_at: toJson(p.created_at),
    days: (daysOf.get(p.id) ?? []).map((d) => ({
      ...d,
      is_rest_day: d.is_rest_day !== 0,
      exercises: d.is_rest_day ? [] : (exercisesOf.get(d.id) ?? []).map((e) => ({
        id: e.id, program_day_id: e.program_day_id, exercise_id: e.exercise_id, ...given({ order_index: e.order_index }), notes: e.notes,
        rest_seconds: e.rest_seconds, superset_group: e.superset_group, exercise: exerciseOf(e),
        sets: (setsOf.get(e.id) ?? []).map(({ suggested_weight, suggested_reps, suggested_is_pr, ...s }) => ({
          ...s,
          ...(suggested_weight === null ? {} : { suggested_weight }), ...(suggested_reps === null ? {} : { suggested_reps }),
          ...given({ suggested_is_pr: suggested_is_pr !== 0 }),
        })),
      })),
    })),
    current_day_index: due.get(p.id) ?? 0,
  }))
}

/**
 * Which day of each program is due: the workout day after the one last logged, in cycle order.
 * It follows the day a workout was logged for, not a count, so repeating a day or logging one out
 * of order never desyncs it. Newer workouts without a day (older clients) each advance it by one.
 * Those whose day was removed or made a rest day (program_day_dropped) don't count: their place in
 * the cycle is unknown, and one edit would otherwise move the due day by however many there were.
 */
function currentDays(ctx: Ctx, uid: number, daysOf: Map<number, DayRow[]>): Map<number, number> {
  const due = new Map<number, number>()
  for (const ids of chunks([...daysOf.keys()])) {
    // `+` keeps SQLite on the program's index: the user's would read their whole history.
    const last = ctx.db.all<{ program_id: number; day: number; started_at: string; id: number }>(
      `SELECT program_id, day, started_at, id FROM (
         SELECT w.program_id, w.program_day_id AS day, w.started_at, w.id,
           ROW_NUMBER() OVER (PARTITION BY w.program_id ORDER BY w.started_at DESC, w.id DESC) AS n
         FROM workouts w JOIN program_days d ON d.id = w.program_day_id AND d.program_id = w.program_id AND d.is_rest_day = 0
         WHERE w.program_id IN (${marks(ids.length)}) AND +w.user_id = ?) WHERE n = 1`, ...ids, uid)
    const unlinked = ctx.db.all<{ program_id: number; started_at: string; id: number }>(
      `SELECT program_id, started_at, id FROM workouts
       WHERE program_id IN (${marks(ids.length)}) AND +user_id = ? AND +program_day_id IS NULL AND program_day_dropped = 0`, ...ids, uid)
    for (const id of ids) {
      const workoutDays = daysOf.get(id)!.flatMap((d, index) => (d.is_rest_day ? [] : [{ id: d.id, index }]))
      if (!workoutDays.length) continue
      const anchor = last.find((l) => l.program_id === id)
      const after = unlinked.filter((w) => w.program_id === id
        && (!anchor || w.started_at > anchor.started_at || (w.started_at === anchor.started_at && w.id > anchor.id))).length
      // -1 without an anchor, so the first workout day is due.
      const at = workoutDays.findIndex((d) => d.id === anchor?.day)
      due.set(id, workoutDays[(at + 1 + after) % workoutDays.length]!.index)
    }
  }
  return due
}

/** The days with their exercises checked. A rest day has none, even if the client sent some. */
function resolveDays(ctx: Ctx, uid: number, days: readonly ProgramDayInput[]) {
  const all = resolveExercises(ctx, uid, days.flatMap((d) => d.exercises ?? []))
  let at = 0
  return days.map((d) => {
    const exercises = all.slice(at, (at += d.exercises?.length ?? 0))
    return { ...d, exercises: d.is_rest_day ? [] : exercises }
  })
}
type Day = ReturnType<typeof resolveDays>[number]

export function createProgram(ctx: Ctx, uid: number, input: ProgramInput): number {
  return ctx.db.tx(() => {
    const days = resolveDays(ctx, uid, input.days ?? [])
    const { id } = ctx.db.run('INSERT INTO programs (user_id, name, notes, created_at) VALUES (?, ?, ?, ?)', uid, input.name, input.notes ?? '', toSql(ctx.now()))
    days.forEach((day, i) => insertDay(ctx, id, i, day))
    return id
  })
}

function insertDay(ctx: Ctx, programId: number, index: number, day: Day) {
  const { id } = ctx.db.run(
    'INSERT INTO program_days (program_id, order_index, is_rest_day, name) VALUES (?, ?, ?, ?)', programId, index, day.is_rest_day ? 1 : 0, day.name ?? '')
  insertExercises(ctx, programId, id, day.exercises)
}

const SET_COLUMNS = ['program_exercise_id', 'set_number', 'target_reps', 'target_weight', 'target_duration', 'target_distance']

function insertExercises(ctx: Ctx, programId: number, dayId: number, exercises: readonly ProgramExerciseInput[]) {
  const groups = normaliseSupersets(exercises.map((e) => e.superset_group))
  const sets = exercises.flatMap((e, i) => {
    const { id } = ctx.db.run(
      `INSERT INTO program_exercises (program_id, program_day_id, exercise_id, order_index, notes, rest_seconds, superset_group)
       VALUES (?, ?, ?, ?, ?, ?, ?)`, programId, dayId, e.exercise_id, i, e.notes ?? '', e.rest_seconds ?? 0, groups[i]!)
    return (e.sets ?? []).map((s, j) => [id, s.set_number || j + 1, s.target_reps ?? 0, s.target_weight ?? 0, s.target_duration ?? 0, s.target_distance ?? 0])
  })
  insertRows(ctx, 'program_sets', SET_COLUMNS, sets)
}

/**
 * An edit. Days keep their rows, matched by id, because workouts point at them: new rows for every
 * edit would unlink the whole history and put the cycle back to its first day. A client too old to
 * send ids is matched by position. `keepSupersets` is for one too old to send groups.
 */
export function updateProgram(ctx: Ctx, uid: number, id: number, input: ProgramInput, keepSupersets: boolean) {
  ctx.db.tx(() => {
    if (!ctx.db.get('SELECT 1 FROM programs WHERE id = ? AND user_id = ?', id, uid)) throw new ApiError('PROGRAM_NOT_FOUND')
    const days = resolveDays(ctx, uid, input.days ?? [])
    ctx.db.run('UPDATE programs SET name = ?, notes = ? WHERE id = ?', input.name, input.notes ?? '', id)
    const stored = ctx.db.all<{ id: number }>('SELECT id FROM program_days WHERE program_id = ? ORDER BY order_index, id', id).map((d) => d.id)
    const byId = input.day_ids_known || days.some((d) => d.id)
    const left = new Set(stored)
    days.forEach((day, i) => {
      const dayId = byId ? day.id : stored[i]
      // Another program's id, or one sent twice, is a new day: a request can't reach outside this program.
      if (!dayId || !left.delete(dayId)) return insertDay(ctx, id, i, day)
      ctx.db.run('UPDATE program_days SET order_index = ?, is_rest_day = ?, name = ? WHERE id = ?', i, day.is_rest_day ? 1 : 0, day.name ?? '', dayId)
      let { exercises } = day
      if (keepSupersets) {
        const before = ctx.db.all<{ exercise_id: number; superset_group: Group }>(
          'SELECT exercise_id, superset_group FROM program_exercises WHERE program_day_id = ? ORDER BY order_index', dayId)
        const groups = carrySupersets(before, exercises.map((e) => e.exercise_id))
        exercises = exercises.map((e, j) => ({ ...e, superset_group: groups[j] }))
      }
      ctx.db.run('DELETE FROM program_exercises WHERE program_day_id = ?', dayId)
      if (day.is_rest_day) dropDay(ctx, dayId)
      insertExercises(ctx, id, dayId, exercises)
    })
    for (const dayId of left) {
      dropDay(ctx, dayId)
      ctx.db.run('DELETE FROM program_days WHERE id = ?', dayId)
    }
  })
}

/** Unlinks the workouts of a day that is no longer a workout day, marked so they don't count (see currentDays). */
const dropDay = (ctx: Ctx, dayId: number) =>
  ctx.db.run('UPDATE workouts SET program_day_id = NULL, program_day_dropped = 1 WHERE program_day_id = ?', dayId)

export function deleteProgram(ctx: Ctx, uid: number, id: number) {
  if (!ctx.db.run('DELETE FROM programs WHERE id = ? AND user_id = ?', id, uid).changes) throw new ApiError('PROGRAM_NOT_FOUND')
}

/** Takes the suggested targets of some sets and drops those of others. Ids outside the program do nothing. */
export function resolveSuggestions(ctx: Ctx, uid: number, id: number, accept: readonly number[], dismiss: readonly number[]) {
  ctx.db.tx(() => {
    if (!ctx.db.get('SELECT 1 FROM programs WHERE id = ? AND user_id = ?', id, uid)) throw new ApiError('PROGRAM_NOT_FOUND')
    const clear = (take: string, sets: readonly number[]) => {
      for (const ids of chunks(sets)) {
        ctx.db.run(
          `UPDATE program_sets SET ${take} suggested_weight = NULL, suggested_reps = NULL, suggested_is_pr = 0
           WHERE id IN (${marks(ids.length)}) AND program_exercise_id IN (SELECT id FROM program_exercises WHERE program_id = ?)`, ...ids, id)
      }
    }
    clear('target_weight = COALESCE(suggested_weight, target_weight), target_reps = COALESCE(suggested_reps, target_reps),', accept)
    clear('', dismiss)
  })
}
