import type { Context } from 'hono'
import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import {
  archiveExercise, createCustomExercise, type CustomExerciseInput, exerciseUsage, mergeExercise, normalizeCustom, unarchiveExercise, updateCustomExercise,
} from '../stores/custom-exercises.ts'
import { getExercise, normalizeLocale, visibleExercise } from '../stores/exercises.ts'
import { bodyOf, idOf, int, list, object, parse, text } from '../validate.ts'

const BODY = object({
  name: text(), muscle_group: text(), equipment: text(), category: text(), secondary_muscles: list(text()), tracking_type: text(),
  description: text(), instructions: list(text(), { optional: true }), client_id: text(),
})
// Run on what normalizing left, so blanks don't count.
const RULES = object({
  name: text({ required: true, max: 100 }), muscle_group: text({ required: true }), secondary_muscles: list(text(), { max: 10 }), description: text({ max: 2000 }),
})
const MAX_STEPS = 30
const MAX_STEP = 300
const MAX_TEXT = 2000
const CONTROL = /\p{Cc}/u
const length = (s: string) => [...s].length

async function customExercise(c: Context): Promise<CustomExerciseInput> {
  const input = normalizeCustom(await bodyOf(c, BODY))
  const steps = input.instructions
  if (steps.length > MAX_STEPS) throw new ApiError('INSTRUCTIONS_TOO_MANY', { max: MAX_STEPS })
  if (steps.some((s) => CONTROL.test(s))) throw new ApiError('INSTRUCTION_CONTROL_CHARS')
  if (steps.some((s) => length(s) > MAX_STEP)) throw new ApiError('INSTRUCTION_TOO_LONG', { max: MAX_STEP })
  if (length(input.description) > MAX_TEXT) throw new ApiError('INSTRUCTIONS_TEXT_TOO_LONG', { max: MAX_TEXT })
  parse(RULES, input)
  if (CONTROL.test(input.name)) throw new ApiError('DISPLAY_NAME_CONTROL_CHARS')
  return input
}

export function exerciseCustomRoutes(api: App, ctx: Ctx) {
  const exerciseId = (c: Context) => idOf(c, 'id', 'INVALID_EXERCISE_ID')
  const exercise = (c: Context, id: number) => getExercise(ctx, c.get('uid'), id, normalizeLocale(c.req.query('locale')))

  api.post('/exercises', async (c) => {
    const input = await customExercise(c)
    if (input.client_id && !/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(input.client_id)) throw new ApiError('INVALID_CLIENT_ID')
    const { id, created } = createCustomExercise(ctx, c.get('uid'), input)
    return c.json({ data: exercise(c, id) }, created ? 201 : 200)
  })
  api.put('/exercises/:id', async (c) => {
    const id = exerciseId(c)
    updateCustomExercise(ctx, c.get('uid'), id, await customExercise(c))
    return c.json({ data: exercise(c, id) })
  })
  api.post('/exercises/:id/archive', (c) => {
    const id = exerciseId(c)
    archiveExercise(ctx, c.get('uid'), id)
    return c.json({ data: exercise(c, id) })
  })
  api.post('/exercises/:id/unarchive', (c) => {
    const id = exerciseId(c)
    unarchiveExercise(ctx, c.get('uid'), id)
    return c.json({ data: exercise(c, id) })
  })
  api.get('/exercises/:id/usage', (c) => {
    const id = exerciseId(c)
    if (!visibleExercise(ctx, c.get('uid'), id)) throw new ApiError('EXERCISE_NOT_FOUND')
    const into = Number(c.req.query('into'))
    return c.json({ data: exerciseUsage(ctx, c.get('uid'), id, Number.isSafeInteger(into) ? into : 0) })
  })
  api.post('/exercises/:id/merge', async (c) => {
    const id = exerciseId(c)
    const { into_id } = await bodyOf(c, object({ into_id: int() }))
    const moved = mergeExercise(ctx, c.get('uid'), id, into_id)
    return c.json({ data: { ...moved, into: exercise(c, into_id) } })
  })
}
