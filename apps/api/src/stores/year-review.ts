import type { Ctx } from '../context.ts'
import { marks } from '../db.ts'
import { addDays } from '../time.ts'
import { localized } from './exercises.ts'

/** How many workouts a year needs before its recap is worth showing. */
const MIN_WORKOUTS = 10

/** The workout's own wall clock, by the offset recorded with it. Day, weekday and hour are all read off this. */
const LOCAL = "datetime(w.started_at, COALESCE(w.tz_offset_minutes, 0) || ' minutes')"
/** A set that counts: not a warm-up, at least one rep. */
const WORKING = 'st.is_warmup = 0 AND st.reps >= 1'

const utcDay = (day: string) => Date.parse(`${day}T00:00:00Z`)
const daysBetween = (a: string, b: string) => (utcDay(b) - utcDay(a)) / 86_400_000
/** 0 for Monday. */
const weekday = (day: string) => (new Date(utcDay(day)).getUTCDay() + 6) % 7

/** The Monday on or before January 1, and how many weeks from it hold a day of the year. */
export function yearWeeks(year: number) {
  const jan1 = `${year}-01-01`
  const monday = addDays(jan1, -weekday(jan1))
  return { monday, weeks: Math.floor(daysBetween(monday, `${year}-12-31`) / 7) + 1 }
}

function longestRun(weeks: number[]) {
  let best = 0
  let run = 0
  for (const n of weeks) {
    run = n > 0 ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

type Block = { workout: number; exercise: number; muscle: string; sets: number; reps: number; volume: number; heaviest: number }

/** One calendar year of the person's workouts, each in the year it was in where it happened. */
export function yearReview(ctx: Ctx, uid: number, year: number, locale = '') {
  const from = `${year}-01-01`
  const to = `${year + 1}-01-01`
  // The day around the year lets the index on started_at pick the rows, before the local time decides.
  const inYear = `w.user_id = ? AND w.started_at >= ? AND w.started_at < ? AND ${LOCAL} >= ? AND ${LOCAL} < ?`
  const range = [uid, addDays(from, -1), addDays(to, 1), from, to]

  const { monday, weeks: weekCount } = yearWeeks(year)
  const weeks = Array<number>(weekCount).fill(0)
  const weekdays = Array<number>(7).fill(0)
  const hours = Array<number>(24).fill(0)
  const months = Array.from({ length: 12 }, () => ({ workouts: 0, volume_lbs: 0 }))
  const monthOf = new Map<number, (typeof months)[number]>()
  let duration = 0
  const workouts = ctx.db.all<{ id: number; local: string; duration: number }>(
    `SELECT w.id, ${LOCAL} AS local, w.duration FROM workouts w WHERE ${inYear}`, ...range)
  for (const w of workouts) {
    const day = w.local.slice(0, 10)
    const month = months[Number(day.slice(5, 7)) - 1]!
    month.workouts++
    monthOf.set(w.id, month)
    weekdays[weekday(day)]!++
    hours[Number(w.local.slice(11, 13))]!++
    weeks[Math.floor(daysBetween(monday, day) / 7)]!++
    duration += w.duration
  }

  // One row per exercise of a workout, in the order the workouts happened.
  const blocks = ctx.db.all<Block>(
    `SELECT w.id AS workout, e.id AS exercise, e.muscle_group AS muscle, COUNT(*) AS sets, SUM(st.reps) AS reps,
            SUM(st.weight * st.reps) AS volume, MAX(st.weight) AS heaviest
     FROM workouts w
     JOIN workout_exercises we ON we.workout_id = w.id
     JOIN exercises e ON e.id = we.exercise_id
     JOIN sets st ON st.workout_exercise_id = we.id
     WHERE ${inYear} AND ${WORKING}
     GROUP BY w.id, e.id
     ORDER BY w.started_at, w.id, e.id`, ...range)
  let sets = 0
  let reps = 0
  let volume = 0
  const totals = new Map<number, { exercise_id: number; workouts: number; sets: number }>()
  const byMuscle = new Map<string, number>()
  for (const b of blocks) {
    sets += b.sets
    reps += b.reps
    volume += b.volume
    monthOf.get(b.workout)!.volume_lbs += b.volume
    byMuscle.set(b.muscle, (byMuscle.get(b.muscle) ?? 0) + b.sets)
    const t = totals.get(b.exercise) ?? { exercise_id: b.exercise, workouts: 0, sets: 0 }
    t.workouts++
    t.sets += b.sets
    totals.set(b.exercise, t)
  }
  const top = [...totals.values()]
    .sort((a, b) => b.workouts - a.workouts || b.sets - a.sets || a.exercise_id - b.exercise_id)
    .slice(0, 5)
  const records = weightRecords(ctx, uid, from, blocks)
  const nameOf = exerciseNames(ctx, [...top, ...records.top].map((x) => x.exercise_id), locale)

  return {
    year, min_workouts: MIN_WORKOUTS, eligible: workouts.length >= MIN_WORKOUTS,
    workouts: workouts.length, duration_seconds: duration, volume_lbs: volume, sets, reps,
    best_week_streak: longestRun(weeks), active_weeks: weeks.filter((n) => n > 0).length,
    weeks, months, weekdays, hours,
    top_exercises: top.map((t) => ({ exercise_id: t.exercise_id, name: nameOf(t.exercise_id), workouts: t.workouts, sets: t.sets })),
    muscles: [...byMuscle].map(([muscle, n]) => ({ muscle, sets: n })).sort((a, b) => b.sets - a.sets || (a.muscle < b.muscle ? -1 : 1)),
    records: { count: records.count, top: records.top.map((r) => ({ ...r, name: nameOf(r.exercise_id) })) },
  }
}

/**
 * Counts the workouts whose heaviest working set beat the best until then, which starts at the heaviest
 * before the year. An exercise with no weight before the year has nothing to beat: its first workout
 * only sets the mark.
 */
function weightRecords(ctx: Ctx, uid: number, from: string, blocks: Block[]) {
  const before = new Map(ctx.db.all<{ id: number; best: number }>(
    `SELECT we.exercise_id AS id, MAX(st.weight) AS best
     FROM workouts w
     JOIN workout_exercises we ON we.workout_id = w.id
     JOIN sets st ON st.workout_exercise_id = we.id
     WHERE w.user_id = ? AND w.started_at < ? AND ${LOCAL} < ? AND ${WORKING} AND st.weight > 0
     GROUP BY we.exercise_id`, uid, addDays(from, 1), from).map((r) => [r.id, r.best]))
  const best = new Map(before)
  let count = 0
  for (const b of blocks) {
    if (b.heaviest <= 0) continue
    const until = best.get(b.exercise)
    if (until !== undefined && b.heaviest <= until) continue
    if (until !== undefined) count++
    best.set(b.exercise, b.heaviest)
  }
  const top = [...before]
    .map(([exercise_id, prior]) => ({ exercise_id, before_lbs: prior, best_lbs: best.get(exercise_id)!, gain_lbs: best.get(exercise_id)! - prior }))
    .filter((r) => r.gain_lbs > 0)
    .sort((a, b) => b.gain_lbs - a.gain_lbs || a.exercise_id - b.exercise_id)
    .slice(0, 3)
  return { count, top }
}

function exerciseNames(ctx: Ctx, ids: number[], locale: string): (id: number) => string {
  if (!ids.length) return () => ''
  const text = localized(locale)
  const names = new Map(ctx.db.all<{ id: number; name: string }>(
    `SELECT e.id, ${text.name} AS name FROM exercises e ${text.join} WHERE e.id IN (${marks(ids.length)})`, ...text.params, ...ids,
  ).map((e) => [e.id, e.name]))
  return (id) => names.get(id) ?? ''
}
