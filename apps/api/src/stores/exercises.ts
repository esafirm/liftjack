import { FILMED } from '../../../../packages/shared/src/utils/clips.ts'
import type { Ctx } from '../context.ts'
import { chunks, marks, type SqlValue } from '../db.ts'
import { ApiError } from '../errors.ts'
import { search } from './search.ts'
import { resolvedTrackingType } from './tracking-type.ts'

export type Exercise = {
  id: number
  /** A catalog exercise's name for code, the same on every server. */
  slug?: string
  name: string
  muscle_group: string
  secondary_muscles: string[]
  category: string
  equipment: string
  description: string
  instructions: string[]
  image_url?: string
  is_custom: boolean
  archived: boolean
  merged_into_id?: number
  photo_id?: string
  tracking_type: string
  tracking_type_overridden?: true
}

/** The one spelling of a locale, as the catalog's translations have it: 'es', 'pt-BR'. English for anything unusable. */
export function normalizeLocale(raw = ''): string {
  const s = raw.trim()
  if (s.length > 35 || !/^[a-z]{2,8}(-[a-z0-9]+)*$/i.test(s)) return 'en'
  const [language, ...rest] = s.split('-')
  return [language!.toLowerCase(), ...rest.map((t) => t.toUpperCase())].join('-')
}
export const baseLanguage = (locale: string) => locale.split('-')[0]!

/**
 * The text an exercise (`e`) shows: the reader's locale, else its base language, else English,
 * field by field. `params` go where the join is.
 */
export function localized(locale: string): { name: string; description: string; instructions: string; join: string; params: string[] } {
  const l = normalizeLocale(locale)
  if (l === 'en') return { name: 'e.name', description: 'e.description', instructions: 'e.instructions', join: '', params: [] }
  return {
    name: "COALESCE(NULLIF(tr.name, ''), e.name)",
    description: "COALESCE(NULLIF(tr.description, ''), e.description)",
    instructions: "COALESCE(NULLIF(tr.instructions, '[]'), e.instructions)",
    join: `LEFT JOIN exercise_translations tr ON tr.id = (
      SELECT t.id FROM exercise_translations t WHERE t.exercise_id = e.id AND t.locale IN (?, ?) ORDER BY t.locale = ? DESC LIMIT 1)`,
    params: [l, baseLanguage(l), l],
  }
}

type ExerciseRow = {
  id: number; slug: string | null; name: string; english: string; muscle_group: string; secondary_muscles: string; category: string
  equipment: string; description: string; instructions: string; image_url: string; is_custom: number; archived: number
  merged_into_id: number | null; photo_id: string | null; tracking_type: string; tracking_type_overridden: number
}

/** Exercises as `uid` sees them, in `locale`. `where` is about the row `e`. */
function rows(ctx: Ctx, uid: number, locale: string, where: string, params: SqlValue[], tail = '', tailParams: SqlValue[] = []): ExerciseRow[] {
  const text = localized(locale)
  const tracking = resolvedTrackingType()
  return ctx.db.all<ExerciseRow>(
    `SELECT e.id, e.slug, ${text.name} AS name, e.name AS english, e.muscle_group, e.secondary_muscles, e.category, e.equipment,
       ${text.description} AS description, ${text.instructions} AS instructions, e.image_url, e.owner_user_id IS NOT NULL AS is_custom,
       e.archived_at IS NOT NULL AS archived, e.merged_into_id, e.photo_id, ${tracking.columns}
     FROM exercises e ${text.join} ${tracking.join} WHERE ${where} ${tail}`,
    ...text.params, uid, ...params, ...tailParams,
  )
}

const toExercise = (r: ExerciseRow): Exercise => ({
  id: r.id,
  ...(r.slug && { slug: r.slug }),
  name: r.name,
  muscle_group: r.muscle_group,
  secondary_muscles: JSON.parse(r.secondary_muscles),
  category: r.category,
  equipment: r.equipment,
  description: r.description,
  instructions: JSON.parse(r.instructions),
  ...(r.image_url && { image_url: r.image_url }),
  is_custom: r.is_custom === 1,
  archived: r.archived === 1,
  ...(r.merged_into_id !== null && { merged_into_id: r.merged_into_id }),
  ...(r.photo_id && { photo_id: r.photo_id }),
  tracking_type: r.tracking_type,
  ...(r.tracking_type_overridden === 1 && { tracking_type_overridden: true as const }),
})

export type ExerciseFilter = {
  q?: string; muscle_group?: string; category?: string; equipment?: string; locale?: string
  /** 'filmed' or 'drawn': what the clip is. A person's own exercise has none. */
  video?: string
  /** Only the user's own, not archived. Without it a list is the catalog alone. */
  mine?: boolean
  limit: number
  /** From 1. */
  page?: number
}

export function listExercises(ctx: Ctx, uid: number, f: ExerciseFilter): Exercise[] {
  const where = [f.mine ? 'e.owner_user_id = ? AND e.archived_at IS NULL' : 'e.owner_user_id IS NULL AND e.upstream_missing_at IS NULL']
  const params: SqlValue[] = f.mine ? [uid] : []
  for (const key of ['muscle_group', 'category', 'equipment'] as const) {
    if (!f[key]) continue
    where.push(`e.${key} = ?`)
    params.push(f[key])
  }
  if (f.video === 'filmed' || f.video === 'drawn') {
    // One value, as a query takes 100 at most.
    where.push(`e.slug ${f.video === 'drawn' ? 'NOT ' : ''}IN (SELECT value FROM json_each(?))`)
    params.push(JSON.stringify(FILMED))
  }
  const locale = f.locale ?? 'en'
  const offset = (Math.max(1, f.page ?? 1) - 1) * f.limit
  const q = f.q?.trim()
  if (!q) return rows(ctx, uid, locale, where.join(' AND '), params, 'ORDER BY name, e.id LIMIT ? OFFSET ?', [f.limit, offset]).map(toExercise)
  // Ranked as a whole, then cut: a later page never holds a better match than an earlier one.
  return search(q, rows(ctx, uid, locale, where.join(' AND '), params, 'ORDER BY e.id'), (r) => ({
    names: r.name === r.english ? [r.name] : [r.name, r.english],
    also: [r.muscle_group, r.equipment],
  })).slice(offset, offset + f.limit).map(toExercise)
}

/** The catalog exercises with these slugs, at most 60, by name. */
export const exercisesBySlug = (ctx: Ctx, uid: number, slugs: string[], locale: string): Exercise[] =>
  slugs.length ? rows(ctx, uid, locale, `e.slug IN (${marks(slugs.length)}) AND e.owner_user_id IS NULL`, slugs, 'ORDER BY name, e.id').map(toExercise) : []

/** A catalog exercise or the user's own, archived or not. */
export function getExercise(ctx: Ctx, uid: number, id: number, locale: string): Exercise {
  const [row] = rows(ctx, uid, locale, 'e.id = ? AND (e.owner_user_id IS NULL OR e.owner_user_id = ?)', [id, uid])
  if (!row) throw new ApiError('EXERCISE_NOT_FOUND')
  return toExercise(row)
}

/** Whether the user may see and log it: a catalog row or their own, archived ones included (old workouts stay editable). */
export const visibleExercise = (ctx: Ctx, uid: number, id: number): boolean =>
  ctx.db.get('SELECT 1 FROM exercises WHERE id = ? AND (owner_user_id IS NULL OR owner_user_id = ?)', id, uid) !== undefined

/** What a set of each exercise asks for, as the user sees it. Ids they can't see are left out. */
export function trackingTypes(ctx: Ctx, uid: number, ids: number[]): Map<number, string> {
  const { columns, join } = resolvedTrackingType()
  const out = new Map<number, string>()
  for (const part of chunks([...new Set(ids)])) {
    const found = ctx.db.all<{ id: number; tracking_type: string }>(
      `SELECT e.id, ${columns} FROM exercises e ${join} WHERE e.id IN (${marks(part.length)}) AND (e.owner_user_id IS NULL OR e.owner_user_id = ?)`,
      uid, ...part, uid,
    )
    for (const r of found) out.set(r.id, r.tracking_type)
  }
  return out
}
