import type { Ctx } from '../context.ts'
import { addDays, toJson } from '../time.ts'

/**
 * What a user did of one exercise. A set counts when it is no warm-up and has a rep. Two blocks of
 * the exercise in one workout are one workout. Every query starts at the exercise's blocks and
 * reads only the sets of the user's own workouts (CROSS JOIN keeps SQLite to that order).
 */
const LOGGED = `FROM workout_exercises we
  CROSS JOIN workouts w ON w.id = we.workout_id AND w.user_id = ?
  CROSS JOIN sets s ON s.workout_exercise_id = we.id
  WHERE we.exercise_id = ? AND s.is_warmup = 0`

const MAX_POINTS = 150
/** Epley's estimate says little past this many reps. */
const EPLEY_MAX_REPS = 12
const RECORD_REPS = [1, 3, 5, 8, 10, 12]
const BODYWEIGHT = ['body-only', 'none', 'body only', 'bodyweight']

type HistorySet = { weight: number; reps: number }
/** When and where a workout happened, as every answer here says it. */
type At = { workout_id: number; started_at: string; tz_offset_minutes?: number }
type Logged = { at: At; name: string; /** The local day it started on. */ day: string; sets: HistorySet[] }
type Best = At & { value: number; is_new: boolean }

/** The heaviest set, or null without a weighted one. */
export function personalRecord(ctx: Ctx, uid: number, exerciseId: number) {
  const pr = ctx.db.get<{ weight: number; reps: number; started_at: string; workout_id: number }>(
    `SELECT s.weight, s.reps, w.started_at, w.id AS workout_id ${LOGGED} AND s.weight > 0 ORDER BY s.weight DESC, s.reps DESC LIMIT 1`, uid, exerciseId,
  )
  return pr ? { weight: pr.weight, reps: pr.reps, estimated_1rm: pr.weight * (1 + pr.reps / 30), date: toJson(pr.started_at), workout_id: pr.workout_id } : null
}

/** The latest workouts with the exercise, one point each. */
export const exerciseHistory = (ctx: Ctx, uid: number, exerciseId: number, limit: number) =>
  ctx.db.all<{ date: string; max_weight: number; total_volume: number; sets_count: number }>(
    `SELECT w.started_at AS date, MAX(s.weight) AS max_weight, SUM(s.reps * s.weight) AS total_volume, COUNT(s.id) AS sets_count
     ${LOGGED} GROUP BY w.id ORDER BY w.started_at DESC, w.id DESC LIMIT ?`, uid, exerciseId, limit,
  ).map((p) => ({ ...p, date: toJson(p.date) }))

const round2 = (n: number) => Math.round(n * 100) / 100
const epley = (s: HistorySet) => round2(s.reps <= 1 ? s.weight : s.weight * (1 + s.reps / 30))

/** The user's workouts with the exercise, oldest first. */
function load(ctx: Ctx, uid: number, exerciseId: number): { workouts: Logged[]; bodyweight: boolean } {
  const found = ctx.db.all<{ id: number; name: string; started_at: string; tz_offset_minutes: number | null; weight: number; reps: number }>(
    `SELECT w.id, w.name, w.started_at, w.tz_offset_minutes, s.weight, s.reps ${LOGGED} AND s.reps >= 1
     ORDER BY w.started_at, w.id, we.order_index, we.id, s.set_number, s.id`, uid, exerciseId,
  )
  const workouts: Logged[] = []
  for (const { id, name, started_at, tz_offset_minutes: offset, weight, reps } of found) {
    let w = workouts.at(-1)
    if (w?.at.workout_id !== id) {
      const at = toJson(started_at)
      w = {
        at: { workout_id: id, started_at: at, ...(offset !== null && { tz_offset_minutes: offset }) },
        name, sets: [], day: new Date(Date.parse(at) + (offset ?? 0) * 60_000).toISOString().slice(0, 10),
      }
      workouts.push(w)
    }
    w!.sets.push({ weight, reps })
  }
  const equipment = ctx.db.get<{ equipment: string }>('SELECT equipment FROM exercises WHERE id = ?', exerciseId)?.equipment ?? ''
  // Without any weight on record it is one too, whatever the catalog says.
  const bodyweight = BODYWEIGHT.includes(equipment.trim().toLowerCase()) || (workouts.length > 0 && found.every((s) => s.weight <= 0))
  return { workouts, bodyweight }
}

/** The records over all of the history, and the workouts that hold one. */
function records(workouts: Logged[], bodyweight: boolean) {
  const holders = new Set<number>()
  const latest = workouts.length >= 2 ? workouts.at(-1) : undefined
  const all = workouts.flatMap((w) => w.sets.map((s) => ({ w, s })))
  type Entry = (typeof all)[number]
  /** The first entry no other beats. */
  const top = (list: Entry[], beats: (a: HistorySet, b: HistorySet) => boolean) =>
    list.reduce<Entry | undefined>((best, x) => (!best || beats(x.s, best.s) ? x : best), undefined)
  const bestSet = (x: Entry | undefined) => (x ? { weight: x.s.weight, reps: x.s.reps, ...x.w.at } : null)

  if (bodyweight) {
    const best = (w: Logged | undefined, value: number): Best | null => {
      if (!w) return null
      holders.add(w.at.workout_id)
      return { value, ...w.at, is_new: w === latest }
    }
    const reps = top(all, (a, b) => a.reps > b.reps)
    const added = top(all.filter((x) => x.s.weight > 0), (a, b) => a.weight > b.weight)
    const totals = workouts.map((w) => w.sets.reduce((n, s) => n + s.reps, 0))
    const most = Math.max(0, ...totals)
    return {
      holders, est_1rm: null, records: [],
      best_set: bestSet(top(all, (a, b) => a.reps > b.reps || (a.reps === b.reps && a.weight > b.weight))),
      bodyweight_records: {
        best_reps: best(reps?.w, reps?.s.reps ?? 0),
        best_total_reps: best(workouts[totals.indexOf(most)], most),
        max_added: best(added?.w, added?.s.weight ?? 0),
      },
    }
  }

  const weighted = all.filter((x) => x.s.weight > 0)
  const byReps = RECORD_REPS.map((reps) => {
    const x = top(weighted.filter((y) => y.s.reps >= reps), (a, b) => a.weight > b.weight)
    if (!x) return { reps, weight: null, workout_id: null, started_at: null, is_new: false }
    holders.add(x.w.at.workout_id)
    return { reps, weight: x.s.weight, ...x.w.at, is_new: x.w === latest }
  })
  const estimated = top(weighted.filter((x) => x.s.reps <= EPLEY_MAX_REPS), (a, b) => epley(a) > epley(b) || (epley(a) === epley(b) && a.weight > b.weight))
  if (estimated) holders.add(estimated.w.at.workout_id)
  return {
    holders, records: byReps, bodyweight_records: null,
    est_1rm: estimated ? epley(estimated.s) : null,
    best_set: bestSet(estimated ?? top(weighted, (a, b) => a.weight > b.weight || (a.weight === b.weight && a.reps > b.reps))),
  }
}

const entry = (w: Logged, holders: Set<number>) => ({ ...w.at, name: w.name, sets: w.sets, is_record: holders.has(w.at.workout_id) })

/** The head of an exercise's page. `since` gives the user's day that many days ago. */
export function exerciseSummary(ctx: Ctx, uid: number, exerciseId: number, since: (days: number) => string) {
  const { workouts, bodyweight } = load(ctx, uid, exerciseId)
  const { holders, ...best } = records(workouts, bodyweight)
  const recent = workouts.slice(-3).reverse().map((w) => entry(w, holders))
  const from = (days: number) => {
    const day = since(days)
    return workouts.filter((w) => w.day >= day).length
  }
  return {
    workouts: workouts.length, bodyweight, last: recent[0] ?? null, ...best, recent,
    record_workout_ids: [...holders].sort((a, b) => a - b),
    range_counts: { 30: from(30), 90: from(90), 365: from(365), all: workouts.length },
  }
}

/** The workouts with the exercise, newest first. */
export function exerciseWorkouts(ctx: Ctx, uid: number, exerciseId: number, offset: number, limit: number) {
  const { workouts, bodyweight } = load(ctx, uid, exerciseId)
  const { holders } = records(workouts, bodyweight)
  return workouts.reverse().slice(offset, offset + limit).map((w) => entry(w, holders))
}

function metrics({ sets }: Logged, bodyweight: boolean) {
  const heaviest = Math.max(0, ...sets.map((s) => s.weight))
  const estimates = bodyweight ? [] : sets.filter((s) => s.weight > 0 && s.reps <= EPLEY_MAX_REPS).map(epley)
  return {
    est_1rm: estimates.length ? Math.max(...estimates) : null,
    max_weight: bodyweight ? 0 : heaviest,
    volume: round2(sets.reduce((n, s) => n + s.weight * s.reps, 0)),
    best_reps: Math.max(...sets.map((s) => s.reps)),
    total_reps: sets.reduce((n, s) => n + s.reps, 0),
    max_added: bodyweight ? heaviest : 0,
  }
}

const monday = (day: string) => addDays(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7))

/**
 * A point per workout from the local day `since` on ('' for all), or per week, or per month, so a
 * chart never gets more than it can show. Records are those of all of the history.
 */
export function exerciseProgress(ctx: Ctx, uid: number, exerciseId: number, since: string) {
  const { workouts, bodyweight } = load(ctx, uid, exerciseId)
  const { holders } = records(workouts, bodyweight)
  const last = workouts.at(-1)?.at
  const points = workouts.filter((w) => w.day >= since).map((w) => {
    const m = metrics(w, bodyweight)
    return { day: w.day, shown: bodyweight ? m.best_reps : m.est_1rm ?? m.max_weight, point: { ...entry(w, holders), ...m, count: 1 } }
  })
  const answer = <P>(bucket: 'workout' | 'week' | 'month', list: P[]) => ({
    bucket, points: list, last_started_at: last?.started_at ?? null,
    ...(last?.tz_offset_minutes !== undefined && { last_tz_offset_minutes: last.tz_offset_minutes }),
  })
  if (points.length <= MAX_POINTS) return answer('workout', points.map((p) => p.point))

  const group = (key: (day: string) => string) => {
    const buckets = new Map<string, typeof points>()
    for (const p of points) {
      const k = key(p.day)
      const held = buckets.get(k)
      if (held) held.push(p)
      else buckets.set(k, [p])
    }
    return [...buckets].sort(([a], [b]) => (a < b ? -1 : 1))
  }
  let bucket: 'week' | 'month' = 'week'
  let buckets = group(monday)
  if (buckets.length > MAX_POINTS) {
    bucket = 'month'
    buckets = group((day) => day.slice(0, 7) + '-01')
  }
  return answer(bucket, buckets.map(([bucket_day, list]) => {
    const most = (key: 'max_weight' | 'volume' | 'best_reps' | 'total_reps' | 'max_added') => Math.max(...list.map((p) => p.point[key]))
    const estimates = list.flatMap((p) => p.point.est_1rm ?? [])
    return {
      // The workout a bucket stands for is its best.
      ...list.reduce((best, p) => (p.shown > best.shown ? p : best)).point,
      est_1rm: estimates.length ? Math.max(...estimates) : null,
      max_weight: most('max_weight'), volume: most('volume'), best_reps: most('best_reps'), total_reps: most('total_reps'), max_added: most('max_added'),
      is_record: list.some((p) => p.point.is_record), count: list.length, bucket_day,
    }
  }))
}
