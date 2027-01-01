import type { Ctx } from '../context.ts'
import { chunks, marks } from '../db.ts'
import { addDays, fromSql, todayOf } from '../time.ts'
import { exerciseColumns, type ExerciseRow } from './workouts.ts'

const WEEK_MS = 7 * 86_400_000
const LIFTS = 8

/** Past this many reps Epley's estimate says little, so such a set has none. */
const EPLEY_MAX_REPS = 12
const round2 = (n: number) => Math.round(n * 100) / 100
const e1rmOf = (weight: number, reps: number) => round2(reps <= 1 ? weight : weight * (1 + reps / 30))

const BODYWEIGHT = new Set(['body-only', 'none', 'body only', 'bodyweight'])

type Logged = { weight: number; reps: number; on: string; week: number }
type Trained = { workouts: Set<number>; sets: number; thisWeek: number; logged: Logged[] }

/**
 * Training over the last `count` weeks, Monday to Sunday, the current one of the user's zone last.
 * A workout belongs to the day it was where it happened, as everywhere else. Two reads by index
 * from the first week on, whatever the history before it.
 */
export function trainingProgress(ctx: Ctx, uid: number, count: number, locale: string) {
  const today = todayOf(ctx, uid)
  const monday = addDays(today, -((new Date(today).getUTCDay() + 6) % 7))
  const first = addDays(monday, -7 * (count - 1))
  const weeks = Array.from({ length: count }, (_, i) => ({ start: addDays(first, 7 * i), sessions: 0, sets: 0, volume: 0 }))
  // A day early, as the instant of a workout east of UTC is on the day before its own.
  const since = `${addDays(first, -1)} 00:00:00`

  const at = new Map<number, { on: string; week: number }>()
  for (const w of ctx.db.all<{ id: number; started_at: string; off: number | null }>(
    'SELECT id, started_at, tz_offset_minutes AS off FROM workouts WHERE user_id = ? AND started_at >= ?', uid, since)) {
    const on = new Date(fromSql(w.started_at).getTime() + (w.off ?? 0) * 60_000).toISOString().slice(0, 10)
    const week = Math.floor((Date.parse(on) - Date.parse(first)) / WEEK_MS)
    if (!weeks[week]) continue
    weeks[week].sessions++
    at.set(w.id, { on, week })
  }

  const exercises = new Map<number, Trained>()
  // In the order they were lifted, so of two equal bests the earlier one stands.
  for (const s of ctx.db.all<{ workout: number; exercise: number; weight: number; reps: number }>(
    `SELECT w.id AS workout, we.exercise_id AS exercise, s.weight, s.reps
     FROM workouts w CROSS JOIN workout_exercises we ON we.workout_id = w.id CROSS JOIN sets s ON s.workout_exercise_id = we.id
     WHERE w.user_id = ? AND w.started_at >= ? AND s.is_warmup = 0 AND (s.reps >= 1 OR s.duration > 0 OR s.distance > 0)
     ORDER BY w.started_at, w.id, we.order_index, s.set_number`, uid, since)) {
    const when = at.get(s.workout)
    if (!when) continue
    const week = weeks[when.week]!
    week.sets++
    week.volume += s.weight * s.reps
    let e = exercises.get(s.exercise)
    if (!e) exercises.set(s.exercise, (e = { workouts: new Set(), sets: 0, logged: [], thisWeek: 0 }))
    e.workouts.add(s.workout)
    e.sets++
    if (when.week === count - 1) e.thisWeek++
    if (s.reps >= 1) e.logged.push({ weight: s.weight, reps: s.reps, ...when })
  }
  for (const w of weeks) w.volume = round2(w.volume)

  const columns = exerciseColumns(locale)
  const about = new Map<number, ExerciseRow>()
  for (const ids of chunks([...exercises.keys()])) {
    for (const e of ctx.db.all<ExerciseRow>(
      `SELECT ${columns.columns} FROM exercises e ${columns.join} WHERE e.id IN (${marks(ids.length)})`, ...columns.params(uid), ...ids)) about.set(e.exercise_id, e)
  }

  const muscles = new Map<string, number>()
  for (const [id, e] of exercises) {
    const muscle = about.get(id)?.muscle_group
    if (muscle && e.thisWeek) muscles.set(muscle, (muscles.get(muscle) ?? 0) + e.thisWeek)
  }

  const lifts = [...exercises]
    .filter(([id, e]) => about.get(id)?.tracking_type === 'weight_reps' && e.logged.length)
    .sort(([a, x], [b, y]) => y.workouts.size - x.workouts.size || y.sets - x.sets || a - b)
    .slice(0, LIFTS)
    .map(([id, { logged }]) => {
      const { exercise_name, tracking_type, equipment } = about.get(id)!
      return { exercise_id: id, name: exercise_name, tracking_type, ...bestOf(logged, equipment, weeks) }
    })

  return {
    weeks,
    sessions: at.size,
    muscles: [...muscles].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets || (a.muscle < b.muscle ? -1 : 1)),
    lifts,
  }
}

/**
 * The best set and the best estimate of each week, by the rules of an exercise's history: the
 * highest estimated 1RM, else the heaviest set. One done with the body alone has no 1RM, so its
 * best is the most reps.
 */
function bestOf(logged: Logged[], equipment: string, weeks: { start: string }[]) {
  const bodyweight = BODYWEIGHT.has(equipment.trim().toLowerCase()) || !logged.some((s) => s.weight > 0)
  const rank = ({ weight, reps }: Logged): [number, number, number] => {
    if (bodyweight) return [0, reps, weight]
    return weight > 0 && reps <= EPLEY_MAX_REPS ? [e1rmOf(weight, reps), weight, reps] : [0, weight, reps]
  }
  let best = logged[0]!
  const byWeek = new Map<number, number>()
  for (const s of logged) {
    const [a, b] = [rank(s), rank(best)]
    if ((a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0) best = s
    if (a[0] > 0) byWeek.set(s.week, Math.max(byWeek.get(s.week) ?? 0, a[0]))
  }
  return {
    best: { weight: best.weight, reps: best.reps, on: best.on },
    series: [...byWeek].sort(([a], [b]) => a - b).map(([week, e1rm]) => ({ week: weeks[week]!.start, e1rm })),
  }
}
