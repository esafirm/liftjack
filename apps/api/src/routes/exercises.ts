import type { Context } from 'hono'
import type { App, AppEnv, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { exerciseHistory, exerciseProgress, exerciseSummary, exerciseWorkouts, personalRecord } from '../stores/exercise-history.ts'
import { exercisesBySlug, getExercise, listExercises, normalizeLocale, visibleExercise } from '../stores/exercises.ts'
import { clearTrackingOverride, setTrackingOverride } from '../stores/tracking-type.ts'
import { daysAgo } from '../time.ts'
import { bodyOf, idOf, invalid, object, text } from '../validate.ts'

const MAX_SLUGS = 60

/** An integer of the query inside [min, max]. Anything else counts as absent. */
function intQuery(c: Context, key: string, min: number, max: number): number | undefined {
  const raw = c.req.query(key) ?? ''
  return /^[+-]?\d+$/.test(raw) && Number(raw) >= min && Number(raw) <= max ? Number(raw) : undefined
}

export function exercisesRoutes(api: App, ctx: Ctx) {
  // Filters are lowercase slugs: `Chest` must not look like a muscle with no exercises.
  const filter = (c: Context, key: string) => c.req.query(key)?.trim().toLowerCase()
  const locale = (c: Context) => normalizeLocale(c.req.query('locale'))

  api.get('/exercises', (c) => {
    const uid = c.get('uid')
    const slugs = c.req.query('slugs')
    if (slugs !== undefined) {
      const wanted = [...new Set(slugs.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))]
      if (wanted.length > MAX_SLUGS) throw invalid([{ code: 'TOO_MANY_ITEMS', params: { field: 'slugs', max: MAX_SLUGS } }])
      return c.json({ data: exercisesBySlug(ctx, uid, wanted, locale(c)) })
    }
    return c.json({
      data: listExercises(ctx, uid, {
        q: c.req.query('q'), muscle_group: filter(c, 'muscle_group'), category: filter(c, 'category'), equipment: filter(c, 'equipment'), video: filter(c, 'video'),
        locale: locale(c), mine: c.req.query('mine') === 'true', limit: intQuery(c, 'limit', 1, 2000) ?? 100, page: intQuery(c, 'page', 1, 1e9),
      }),
    })
  })

  api.get('/exercises/:id', (c) => c.json({ data: getExercise(ctx, c.get('uid'), idOf(c, 'id', 'INVALID_EXERCISE_ID'), locale(c)) }))

  /** The exercise a read is about, a 404 when the user can't see it. */
  const shown = (c: Context<AppEnv>) => {
    const id = idOf(c, 'id', 'INVALID_EXERCISE_ID')
    if (!visibleExercise(ctx, c.get('uid'), id)) throw new ApiError('EXERCISE_NOT_FOUND')
    return id
  }
  api.get('/exercises/:id/prs', (c) => c.json({ data: personalRecord(ctx, c.get('uid'), shown(c)) }))
  api.get('/exercises/:id/history', (c) => c.json({ data: exerciseHistory(ctx, c.get('uid'), shown(c), intQuery(c, 'limit', 1, 100) ?? 20) }))
  api.get('/exercises/:id/summary', (c) => c.json({ data: exerciseSummary(ctx, c.get('uid'), shown(c), (days) => daysAgo(ctx, c.get('uid'), days)) }))
  api.get('/exercises/:id/progress', (c) => {
    const days = intQuery(c, 'days', 1, 3650)
    return c.json({ data: exerciseProgress(ctx, c.get('uid'), shown(c), days ? daysAgo(ctx, c.get('uid'), days) : '') })
  })
  api.get('/exercises/:id/workouts', (c) =>
    c.json({ data: exerciseWorkouts(ctx, c.get('uid'), shown(c), intQuery(c, 'offset', 0, Infinity) ?? 0, intQuery(c, 'limit', 1, 50) ?? 20) }))

  api.put('/exercises/:id/tracking-type', async (c) => {
    const id = idOf(c, 'id', 'INVALID_EXERCISE_ID')
    const { tracking_type } = await bodyOf(c, object({ tracking_type: text() }))
    setTrackingOverride(ctx, c.get('uid'), id, tracking_type.trim().toLowerCase())
    return c.json({ data: getExercise(ctx, c.get('uid'), id, locale(c)) })
  })
  api.delete('/exercises/:id/tracking-type', (c) => {
    const id = idOf(c, 'id', 'INVALID_EXERCISE_ID')
    clearTrackingOverride(ctx, c.get('uid'), id)
    return c.json({ data: getExercise(ctx, c.get('uid'), id, locale(c)) })
  })
}
