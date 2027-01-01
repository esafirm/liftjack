import type { Context } from 'hono'
import type { App, Ctx } from '../context.ts'
import { createProgram, deleteProgram, getProgram, listPrograms, resolveSuggestions, updateProgram } from '../stores/programs.ts'
import { supersetsContiguous, supersetsOmitted } from '../stores/supersets.ts'
import { bodyOf, bool, idOf, int, list, number, object, text, type Value, type Violation } from '../validate.ts'
import { pageFrom } from './workouts.ts'

/** Days, exercises and sets of one program together: each list's own limit says nothing of their product. */
const MAX_ROWS = 2000

const PROGRAM = object({
  name: text({ required: true }),
  notes: text(),
  days: list(object({
    id: int(),
    is_rest_day: bool(),
    name: text(),
    exercises: list(object({
      exercise_id: int({ required: true }),
      notes: text(),
      rest_seconds: int(),
      superset_group: int({ optional: true, gte: 1, lte: 999 }),
      sets: list(object({
        set_number: int(),
        target_reps: int(),
        target_weight: number(),
        target_duration: int({ gte: 0, lte: 86_400 }),
        target_distance: number({ gte: 0, lte: 1_000_000 }),
      }), { max: 500 }),
    }), { max: 500 }),
  }), { max: 500 }),
  day_ids_known: bool(),
})

function acrossDays({ days }: Value<typeof PROGRAM>, out: Violation[]) {
  let rows = days.length
  for (const { is_rest_day, exercises } of days) {
    rows += exercises.reduce((n, e) => n + 1 + e.sets.length, 0)
    if (!is_rest_day && !supersetsContiguous(exercises.map((e) => e.superset_group))) out.push({ code: 'SUPERSET_NOT_CONTIGUOUS' })
  }
  if (rows > MAX_ROWS) out.push({ code: 'TOO_MANY_PROGRAM_ROWS', params: { max: MAX_ROWS } })
}

const RESOLVE = object({ accept: list(int(), { max: 500 }), dismiss: list(int(), { max: 500 }) })

export function programsRoutes(api: App, ctx: Ctx) {
  const programId = (c: Context) => idOf(c, 'id', 'INVALID_PROGRAM_ID')
  const locale = (c: Context) => c.req.query('locale') ?? ''

  api.get('/programs', (c) => c.json({ data: listPrograms(ctx, c.get('uid'), pageFrom(c), locale(c)) }))

  api.post('/programs', async (c) => {
    const input = await bodyOf(c, PROGRAM, acrossDays)
    const id = createProgram(ctx, c.get('uid'), input)
    return c.json({ data: getProgram(ctx, c.get('uid'), id, locale(c)) }, 201)
  })

  api.get('/programs/:id', (c) => c.json({ data: getProgram(ctx, c.get('uid'), programId(c), locale(c)) }))

  api.put('/programs/:id', async (c) => {
    const id = programId(c)
    const input = await bodyOf(c, PROGRAM, acrossDays)
    updateProgram(ctx, c.get('uid'), id, input, supersetsOmitted(await c.req.json()))
    return c.json({ data: getProgram(ctx, c.get('uid'), id, locale(c)) })
  })

  api.delete('/programs/:id', (c) => {
    deleteProgram(ctx, c.get('uid'), programId(c))
    return c.json({ data: { deleted: true } })
  })

  api.post('/programs/:id/suggestions/resolve', async (c) => {
    const id = programId(c)
    const { accept, dismiss } = await bodyOf(c, RESOLVE)
    resolveSuggestions(ctx, c.get('uid'), id, accept, dismiss)
    return c.json({ data: getProgram(ctx, c.get('uid'), id, locale(c)) })
  })
}
