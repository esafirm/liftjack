import type { Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'

/** What an exercise can ask a set for, as in packages/shared/src/utils/trackingTypes.json. The first is the default. */
export const TRACKING_TYPES = ['weight_reps', 'reps', 'time', 'distance_time', 'time_weight'] as const

/** Strength exercises of the catalog that are held for time. Anything else is what the override is for. */
const TIME_SLUGS = ['plank']

/** The type an exercise has unless it says another. */
export function defaultTrackingType(category: string, slug = ''): string {
  if (category === 'cardio') return 'distance_time'
  return category === 'stretching' || TIME_SLUGS.includes(slug) ? 'time' : 'weight_reps'
}

/**
 * The one place an exercise's type for a reader is decided: their override, else its own. For a
 * query whose exercises row is `e`, `reader` being the SQL for the user id ('?' or a column).
 */
export const resolvedTrackingType = (reader = '?') => ({
  columns: 'COALESCE(o.tracking_type, e.tracking_type) AS tracking_type, o.tracking_type IS NOT NULL AS tracking_type_overridden',
  join: `LEFT JOIN exercise_tracking_overrides o ON o.exercise_id = e.id AND o.user_id = ${reader}`,
})

/** The catalog row's own type. A custom exercise's is edited with the exercise, not overridden. */
function overridable(ctx: Ctx, uid: number, id: number): string {
  const row = ctx.db.get<{ owner_user_id: number | null; tracking_type: string }>('SELECT owner_user_id, tracking_type FROM exercises WHERE id = ?', id)
  if (!row || (row.owner_user_id !== null && row.owner_user_id !== uid)) throw new ApiError('EXERCISE_NOT_FOUND')
  if (row.owner_user_id !== null) throw new ApiError('INVALID_EXERCISE_ID')
  return row.tracking_type
}

/** Records the user's own type for a catalog exercise: the row itself is everybody's. */
export function setTrackingOverride(ctx: Ctx, uid: number, id: number, type: string): void {
  if (!(TRACKING_TYPES as readonly string[]).includes(type)) throw new ApiError('INVALID_TAXONOMY', { field: 'tracking_type' })
  // Storing the exercise's own type would freeze it against a later change of the catalog.
  if (overridable(ctx, uid, id) === type) return clearTrackingOverride(ctx, uid, id)
  ctx.db.run(
    `INSERT INTO exercise_tracking_overrides (user_id, exercise_id, tracking_type) VALUES (?, ?, ?)
     ON CONFLICT(user_id, exercise_id) DO UPDATE SET tracking_type = excluded.tracking_type`,
    uid, id, type,
  )
}

export function clearTrackingOverride(ctx: Ctx, uid: number, id: number): void {
  overridable(ctx, uid, id)
  ctx.db.run('DELETE FROM exercise_tracking_overrides WHERE user_id = ? AND exercise_id = ?', uid, id)
}
