import { deflateRawSync, inflateRawSync } from 'node:zlib'
import type { Ctx } from '../context.ts'
import { chunks, marks, type Row } from '../db.ts'
import { dayIn, fromSql, offsetMinutes, toJson, toSql, zoneOf } from '../time.ts'
import { groupBy } from './workouts.ts'

/** Goes up when a reader of the JSON before would misread the new one. A new field doesn't count. */
export const EXPORT_SCHEMA_VERSION = 1
/** The one kg/lb factor: the import multiplies by it and the app shows with it, so a round trip is exact. */
const LBS_PER_KG = 2.20462

/** Workouts read at a time. */
const WORKOUTS = 50
/** Rows of a diary read at a time. */
const LOGS = 500

/**
 * Where each table a user owns is in the JSON. A test compares it with the schema, so a new table
 * fails until someone decides whether it is exported.
 */
export const EXPORTED: Record<string, string> = {
  user_settings: 'settings',
  workouts: 'workouts', workout_exercises: 'workouts[].exercises', sets: 'workouts[].exercises[].sets',
  programs: 'programs', program_days: 'programs[].days', program_exercises: 'programs[].days[].exercises', program_sets: 'programs[].days[].exercises[].sets',
  weight_logs: 'weight_logs', food_logs: 'food_logs', saved_foods: 'saved_foods',
  exercises: 'custom_exercises', exercise_tracking_overrides: 'tracking_overrides',
}

type Settings = {
  weight_unit: string; calorie_target: number; protein_target: number; carb_target: number; fat_target: number; timezone: string; display_name: string
  hide_weight: number; hide_food: number
}
const settingsOf = (ctx: Ctx, uid: number): Settings =>
  ctx.db.get<Settings>(
    `SELECT weight_unit, calorie_target, protein_target, carb_target, fat_target, timezone, display_name, hide_weight, hide_food
     FROM user_settings WHERE user_id = ?`, uid)
  ?? { weight_unit: 'lbs', calorie_target: 2000, protein_target: 150, carb_target: 250, fat_target: 65, timezone: 'UTC', display_name: '', hide_weight: 0, hide_food: 0 }

/** The whole account as one JSON document, in pieces. */
export function* exportJson(ctx: Ctx, uid: number): Generator<string> {
  const settings = settingsOf(ctx, uid)
  const head = {
    schema_version: EXPORT_SCHEMA_VERSION, exported_at: toJson(toSql(ctx.now())), app_version: ctx.config.version,
    units: { weight: 'lb', distance: 'm', duration: 's' },
    settings: { ...settings, hide_weight: settings.hide_weight !== 0, hide_food: settings.hide_food !== 0 },
  }
  yield JSON.stringify(head).slice(0, -1)
  const lists: [string, Iterable<object>][] = [
    ['custom_exercises', customExercises(ctx, uid)],
    ['tracking_overrides', trackingOverrides(ctx, uid)],
    ['workouts', workoutsForJson(ctx, uid)],
    ['programs', programs(ctx, uid)],
    ['weight_logs', logs(ctx, uid, 'weight_logs')],
    ['food_logs', logs(ctx, uid, 'food_logs')],
    ['saved_foods', logs(ctx, uid, 'saved_foods')],
  ]
  for (const [name, rows] of lists) {
    yield `,\n"${name}":[`
    let separator = '\n'
    for (const row of rows) {
      yield separator + JSON.stringify(row)
      separator = ',\n'
    }
    yield ']'
  }
  yield '}\n'
}

type Ref = { ref_id: number; ref_name: string; slug: string | null; custom_uuid: string | null }
const REF = 'e.id AS ref_id, e.name AS ref_name, e.slug, e.custom_uuid'
/** An exercise by its id, which only means something here, and by what it is called on any server. */
const refOf = (r: Ref) => ({ id: r.ref_id, name: r.ref_name, ...(r.slug && { slug: r.slug }), ...(r.custom_uuid && { custom_uuid: r.custom_uuid }) })

const instant = (at: string | null) => (at === null ? null : toJson(at))

function listIn(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return []
  }
}

function* customExercises(ctx: Ctx, uid: number) {
  type Custom = {
    id: number; custom_uuid: string; name: string; muscle_group: string; secondary_muscles: string; category: string; equipment: string; tracking_type: string
    description: string; instructions: string; archived_at: string | null; merged_into_id: number | null; created_at: string | null
  }
  for (const e of ctx.db.all<Custom>(
    `SELECT id, COALESCE(custom_uuid, '') AS custom_uuid, name, muscle_group, secondary_muscles, category, equipment, tracking_type, description, instructions,
       archived_at, merged_into_id, created_at
     FROM exercises WHERE owner_user_id = ? ORDER BY id`, uid)) {
    yield { ...e, secondary_muscles: listIn(e.secondary_muscles), instructions: listIn(e.instructions), archived_at: instant(e.archived_at), created_at: instant(e.created_at) }
  }
}

function* trackingOverrides(ctx: Ctx, uid: number) {
  for (const o of ctx.db.all<Ref & { tracking_type: string }>(
    `SELECT ${REF}, o.tracking_type FROM exercise_tracking_overrides o JOIN exercises e ON e.id = o.exercise_id WHERE o.user_id = ? ORDER BY e.id`, uid)) {
    yield { exercise: refOf(o), tracking_type: o.tracking_type }
  }
}

/** A table without children by its columns, whatever they are, so one added later is exported too. */
function* logs(ctx: Ctx, uid: number, table: 'weight_logs' | 'food_logs' | 'saved_foods') {
  for (let after = 0; ;) {
    const page = ctx.db.all<Row & { id: number }>(`SELECT * FROM ${table} WHERE user_id = ? AND id > ? ORDER BY id LIMIT ?`, uid, after, LOGS)
    for (const { user_id: _, ...row } of page) {
      for (const at of ['logged_at', 'created_at']) if (typeof row[at] === 'string') row[at] = toJson(row[at])
      yield row
    }
    if (page.length < LOGS) return
    after = page.at(-1)!.id
  }
}

type WorkoutRow = {
  id: number; name: string; notes: string; duration: number; started_at: string; tz_offset_minutes: number | null; created_at: string
  program_id: number | null; program_day_id: number | null
}
type ExerciseRow = Ref & {
  id: number; workout_id: number; order_index: number; notes: string; rest_seconds: number; superset_group: number | null; tracking_type: string
}
type SetRow = {
  of: number; set_number: number; reps: number; weight: number; duration: number; distance: number; rpe: number; is_warmup: number
}

/** Every workout with its exercises and sets, oldest first, read a page at a time. */
function* workouts(ctx: Ctx, uid: number) {
  const all = ctx.db.all<{ id: number }>('SELECT id FROM workouts WHERE user_id = ? ORDER BY started_at, id', uid).map((w) => w.id)
  for (const ids of chunks(all, WORKOUTS)) {
    const these = `IN (${marks(ids.length)})`
    const rows = new Map(ctx.db.all<WorkoutRow>(
      `SELECT id, name, notes, duration, started_at, tz_offset_minutes, created_at, program_id, program_day_id FROM workouts WHERE id ${these}`, ...ids).map((w) => [w.id, w]))
    const exercises = groupBy(ctx.db.all<ExerciseRow>(
      `SELECT we.id, we.workout_id, we.order_index, we.notes, we.rest_seconds, we.superset_group, ${REF}, COALESCE(o.tracking_type, e.tracking_type) AS tracking_type
       FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
       LEFT JOIN exercise_tracking_overrides o ON o.exercise_id = e.id AND o.user_id = ?
       WHERE we.workout_id ${these} ORDER BY we.order_index, we.id`, uid, ...ids), (e) => e.workout_id)
    const sets = groupBy(ctx.db.all<SetRow>(
      `SELECT s.workout_exercise_id AS of, s.set_number, s.reps, s.weight, s.duration, s.distance, s.rpe, s.is_warmup
       FROM workout_exercises we CROSS JOIN sets s ON s.workout_exercise_id = we.id
       WHERE we.workout_id ${these} ORDER BY s.set_number, s.id`, ...ids), (s) => s.of)
    for (const id of ids) yield { workout: rows.get(id)!, exercises: (exercises.get(id) ?? []).map((e) => ({ ...e, sets: sets.get(e.id) ?? [] })) }
  }
}

function* workoutsForJson(ctx: Ctx, uid: number) {
  for (const { workout, exercises } of workouts(ctx, uid)) {
    yield {
      ...workout, started_at: toJson(workout.started_at), created_at: toJson(workout.created_at),
      exercises: exercises.map((e) => ({
        exercise: refOf(e), order_index: e.order_index, notes: e.notes, rest_seconds: e.rest_seconds, superset_group: e.superset_group,
        sets: e.sets.map(({ of: _, is_warmup, ...s }) => ({ ...s, is_warmup: is_warmup !== 0 })),
      })),
    }
  }
}

function* programs(ctx: Ctx, uid: number) {
  type Exercise = Ref & { id: number; day: number | null; order_index: number; notes: string; rest_seconds: number; superset_group: number | null }
  type Target = {
    of: number; set_number: number; target_reps: number; target_weight: number; suggested_weight: number | null; suggested_reps: number | null
    suggested_is_pr: number; target_duration: number; target_distance: number
  }
  for (const p of ctx.db.all<{ id: number; name: string; notes: string; created_at: string }>(
    'SELECT id, name, notes, created_at FROM programs WHERE user_id = ? ORDER BY id', uid)) {
    const days = ctx.db.all<{ id: number; order_index: number; name: string; is_rest_day: number }>(
      'SELECT id, order_index, name, is_rest_day FROM program_days WHERE program_id = ? ORDER BY order_index, id', p.id)
    const exercises = ctx.db.all<Exercise>(
      `SELECT pe.id, pe.program_day_id AS day, pe.order_index, pe.notes, pe.rest_seconds, pe.superset_group, ${REF}
       FROM program_exercises pe JOIN exercises e ON e.id = pe.exercise_id WHERE pe.program_id = ? ORDER BY pe.order_index, pe.id`, p.id)
    const sets = groupBy(ctx.db.all<Target>(
      `SELECT s.program_exercise_id AS of, s.set_number, s.target_reps, s.target_weight, s.suggested_weight, s.suggested_reps, s.suggested_is_pr,
         s.target_duration, s.target_distance
       FROM program_exercises pe CROSS JOIN program_sets s ON s.program_exercise_id = pe.id WHERE pe.program_id = ? ORDER BY s.set_number, s.id`, p.id), (s) => s.of)
    const of = (day: number | null) => exercises.filter((e) => e.day === day).map((e) => ({
      exercise: refOf(e), order_index: e.order_index, notes: e.notes, rest_seconds: e.rest_seconds, superset_group: e.superset_group,
      sets: (sets.get(e.id) ?? []).map(({ of: _, suggested_is_pr, ...s }) => ({ ...s, suggested_is_pr: suggested_is_pr !== 0 })),
    }))
    // Of no day: none are written today, but a row an older version left is still the user's.
    const loose = of(null)
    yield {
      ...p, created_at: toJson(p.created_at),
      days: days.map((d) => ({ ...d, is_rest_day: d.is_rest_day !== 0, exercises: of(d.id) })),
      ...(loose.length && { exercises: loose }),
    }
  }
}

/**
 * Keeps a spreadsheet from running a text as a formula: one that opens with = + - @ a tab or a CR,
 * after any apostrophes, gets one more apostrophe, which the import takes off again.
 */
export const csvText = (s: string) => (/^'*[=+\-@\t\r]/.test(s) ? `'${s}` : s)

/** Quoted when it has to be, like Go's encoding/csv. */
const csvCell = (s: string) => (s === '\\.' || /[",\r\n]|^\s/.test(s) ? `"${s.replaceAll('"', '""')}"` : s)
const csvLine = (cells: string[]) => cells.map(csvCell).join(',') + '\n'

const csvNumber = (n: number, places: number) => {
  const p = 10 ** places
  // Halves go away from zero, and -0 is 0.
  return String((Math.sign(n) * Math.round(Math.abs(n) * p)) / p || 0)
}
const pad = (n: number) => String(n).padStart(2, '0')
const csvOffset = (minutes: number) => `${minutes < 0 ? '-' : '+'}${pad(Math.trunc(Math.abs(minutes) / 60))}:${pad(Math.abs(minutes) % 60)}`
const csvDuration = (seconds: number) => {
  const m = Math.max(0, Math.trunc((seconds + 30) / 60))
  return m >= 60 ? `${Math.trunc(m / 60)}h ${m % 60}m` : `${m}m`
}

export const csvHeader = (unit: 'kg' | 'lb') => [
  'Date', 'Workout Name', 'Duration', 'Exercise Name', 'Set Order', `Weight (${unit})`, 'Reps', 'Distance (meters)', 'Seconds', 'Notes', 'Workout Notes',
  'RPE', 'Superset', 'Tracking Type', 'Duration (s)', 'UTC Offset',
]

/**
 * The workouts as the CSV the import reads back: a row per set, oldest workout first. An exercise
 * without sets and a workout without exercises have a row too, or a round trip would lose them.
 * Dates are the clock where the workout was, and the account's for one that never recorded that.
 */
export function* exportCsv(ctx: Ctx, uid: number): Generator<string> {
  const unit = settingsOf(ctx, uid).weight_unit === 'kg' ? 'kg' : 'lb'
  const zone = zoneOf(ctx, uid)
  yield csvLine(csvHeader(unit))
  for (const { workout: w, exercises } of workouts(ctx, uid)) {
    const at = fromSql(w.started_at)
    const date = toSql(new Date(at.getTime() + (w.tz_offset_minutes ?? offsetMinutes(zone, at)) * 60_000))
    const start = [date, csvText(w.name), csvDuration(w.duration)]
    const end = [String(w.duration), w.tz_offset_minutes === null ? '' : csvOffset(w.tz_offset_minutes)]
    const line = (exercise: string, set: string[], notes: string, rpe: string, group: string, tracking: string) =>
      csvLine([...start, exercise, ...set, notes, csvText(w.notes), rpe, group, tracking, ...end])
    const none = ['', '', '', '', '']
    if (!exercises.length) yield line('', none, '', '', '', '')
    for (const e of exercises) {
      const row = (set: string[], rpe: string) => line(csvText(e.ref_name), set, csvText(e.notes), rpe, e.superset_group === null ? '' : String(e.superset_group), e.tracking_type)
      if (!e.sets.length) yield row(none, '')
      let working = 0
      for (const s of e.sets) {
        yield row([
          s.is_warmup ? 'W' : String(++working), csvNumber(unit === 'kg' ? s.weight / LBS_PER_KG : s.weight, 2),
          String(s.reps), csvNumber(s.distance, 2), String(s.duration),
        ], s.rpe > 0 ? csvNumber(s.rpe, 1) : '')
      }
    }
  }
}

/** Characters of a piece before it is packed. */
const PIECE = 1 << 18

/**
 * Reads all of `text` now and sends it piece by piece. Reading it while it is sent would mix in
 * what other requests write meanwhile, and a read that fails then would cut the file short after
 * its 200. Nothing else runs during this call, so the file is the account at one moment. The pieces
 * wait deflated, which makes them some twenty times smaller than the file.
 */
export function snapshot(text: Iterable<string>): ReadableStream<Uint8Array> {
  const pieces: Uint8Array[] = []
  let waiting: string[] = []
  let length = 0
  const pack = () => {
    pieces.push(deflateRawSync(waiting.join('')))
    waiting = []
    length = 0
  }
  for (const s of text) {
    waiting.push(s)
    length += s.length
    if (length >= PIECE) pack()
  }
  if (length) pack()
  let next = 0
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const piece = pieces[next]
      if (!piece) return controller.close()
      delete pieces[next++]
      controller.enqueue(new Uint8Array(inflateRawSync(piece)))
    },
  }, { highWaterMark: 0 })
}

export const exportName = (ctx: Ctx, uid: number, format: string) => `liftjack-export-${dayIn(zoneOf(ctx, uid), ctx.now())}.${format}`
