import type { Context } from 'hono'
import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { finishWorkout } from '../stores/progression.ts'
import { trainingProgress } from '../stores/progress.ts'
import { supersetsContiguous, supersetsOmitted } from '../stores/supersets.ts'
import { deleteWorkout, getWorkout, listWorkouts, updateWorkout, type Page } from '../stores/workouts.ts'
import { bodyOf, bool, idOf, int, list, number, object, text, type Value, type Violation } from '../validate.ts'

/** Sets of one workout together: the limits of its two lists say nothing of their product. */
const MAX_SETS = 500

const WORKOUT = object({
  name: text({ required: true }),
  notes: text(),
  duration: int(),
  started_at: text({ optional: true }),
  tz_offset_minutes: int({ optional: true }),
  client_id: text(),
  program_id: int({ optional: true }),
  program_day_id: int({ optional: true }),
  exercises: list(object({
    exercise_id: int({ required: true }),
    notes: text(),
    rest_seconds: int(),
    superset_group: int({ optional: true, gte: 1, lte: 999 }),
    sets: list(object({
      reps: int(),
      weight: number(),
      duration: int({ gte: 0, lte: 86_400 }),
      distance: number({ gte: 0, lte: 1_000_000 }),
      rpe: number({ gte: 0, lte: 10 }),
      is_warmup: bool(),
      program_set_id: int({ optional: true }),
    }), { max: 500 }),
  }), { max: 500 }),
})

function acrossExercises({ exercises }: Value<typeof WORKOUT>, out: Violation[]) {
  if (!supersetsContiguous(exercises.map((e) => e.superset_group))) out.push({ code: 'SUPERSET_NOT_CONTIGUOUS' })
  if (exercises.reduce((n, e) => n + e.sets.length, 0) > MAX_SETS) out.push({ code: 'TOO_MANY_WORKOUT_SETS', params: { max: MAX_SETS } })
}

const CLIENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** A whole number of the query within bounds, or the default: a list never fails on its paging. */
function queryInt(c: Context, name: string, min: number, max: number, otherwise: number): number {
  const raw = c.req.query(name) ?? ''
  const n = Number(raw)
  return /^\d+$/.test(raw) && n >= min && n <= max ? n : otherwise
}

export const pageFrom = (c: Context): Page => ({
  limit: queryInt(c, 'limit', 1, 100, 20), offset: queryInt(c, 'offset', 0, Number.MAX_SAFE_INTEGER, 0), q: c.req.query('q') ?? '',
})

export function workoutsRoutes(api: App, ctx: Ctx) {
  const workoutId = (c: Context) => idOf(c, 'id', 'INVALID_WORKOUT_ID')
  const locale = (c: Context) => c.req.query('locale') ?? ''

  api.get('/workouts', (c) => c.json({ data: listWorkouts(ctx, c.get('uid'), pageFrom(c), locale(c)) }))

  api.post('/workouts', async (c) => {
    const uid = c.get('uid')
    const input = await bodyOf(c, WORKOUT, acrossExercises)
    if (input.client_id && !CLIENT_ID.test(input.client_id)) throw new ApiError('INVALID_CLIENT_ID')
    const { id, created, progression } = finishWorkout(ctx, uid, input)
    return c.json({ data: { ...getWorkout(ctx, uid, id, locale(c)), ...(progression && { progression }) } }, created ? 201 : 200)
  })

  api.get('/workouts/:id', (c) => c.json({ data: getWorkout(ctx, c.get('uid'), workoutId(c), locale(c)) }))

  api.put('/workouts/:id', async (c) => {
    const uid = c.get('uid')
    const id = workoutId(c)
    const input = await bodyOf(c, WORKOUT, acrossExercises)
    updateWorkout(ctx, uid, id, input, supersetsOmitted(await c.req.json()))
    return c.json({ data: getWorkout(ctx, uid, id, locale(c)) })
  })

  api.delete('/workouts/:id', (c) => {
    deleteWorkout(ctx, c.get('uid'), workoutId(c))
    return c.json({ data: { deleted: true } })
  })

  api.get('/stats/progress', (c) =>
    c.json({ data: trainingProgress(ctx, c.get('uid'), queryInt(c, 'weeks', 1, 104, 12), locale(c)) }))
}
