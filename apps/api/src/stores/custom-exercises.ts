import type { Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { CATEGORIES, EQUIPMENT, MUSCLES } from './taxonomy.ts'
import { defaultTrackingType, TRACKING_TYPES } from './tracking-type.ts'

/** The body of POST and PUT /exercises. */
export type CustomExerciseInput = {
  name: string
  muscle_group: string
  /** body-only without one. */
  equipment?: string
  /** strength without one. */
  category?: string
  secondary_muscles?: string[]
  /** A create without it takes the category's, an edit without it keeps what is stored. */
  tracking_type?: string
  description?: string
  /** Wins over the description, even when empty. An older app sends only the description. */
  instructions?: string[]
  /** A UUID the client picked, so a create sent twice makes one exercise. */
  client_id?: string
}

/** How many a user can have that are not archived. */
export const MAX_CUSTOM = 500

const slug = (s = '') => s.trim().toLowerCase()
const lines = (steps: string[]) => steps.map((s) => s.replaceAll('\t', ' ').trim()).filter(Boolean)

/** What a person typed, trimmed and with the defaults. Doing it twice changes nothing. */
export function normalizeCustom(input: CustomExerciseInput): Required<Omit<CustomExerciseInput, 'client_id'>> & { client_id?: string } {
  const muscle = slug(input.muscle_group)
  // Kept as typed, one per line: numbers the user wrote stay and none are added.
  const instructions = lines(input.instructions ?? (input.description ?? '').split(/[\r\n]/))
  return {
    name: input.name.replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replaceAll('\t', ' ').trim(),
    muscle_group: muscle,
    equipment: slug(input.equipment) || 'body-only',
    category: slug(input.category) || 'strength',
    secondary_muscles: [...new Set((input.secondary_muscles ?? []).map(slug))].filter((m) => m && m !== muscle),
    tracking_type: slug(input.tracking_type),
    description: instructions.join('\n'),
    instructions,
    client_id: input.client_id || undefined,
  }
}

/** Throws INVALID_TAXONOMY for a slug the app doesn't know. An import asks before it makes any exercise. */
export function checkTaxonomy(input: CustomExerciseInput): void {
  const c = normalizeCustom(input)
  const unknown = !MUSCLES.includes(c.muscle_group) ? 'muscle_group'
    : !EQUIPMENT.includes(c.equipment) ? 'equipment'
    : !CATEGORIES.includes(c.category) ? 'category'
    : !c.secondary_muscles.every((m) => MUSCLES.includes(m)) ? 'secondary_muscles'
    : c.tracking_type && !(TRACKING_TYPES as readonly string[]).includes(c.tracking_type) ? 'tracking_type'
    : undefined
  if (unknown) throw new ApiError('INVALID_TAXONOMY', { field: unknown })
}

/** The row someone wants to change. A catalog exercise is nobody's to edit, another user's doesn't exist. */
export function ownExercise(ctx: Ctx, uid: number, id: number): { name: string; archived: boolean; photo_id: string | null } {
  const row = ctx.db.get<{ owner_user_id: number | null; name: string; archived: number; photo_id: string | null }>(
    'SELECT owner_user_id, name, archived_at IS NOT NULL AS archived, photo_id FROM exercises WHERE id = ?', id,
  )
  if (!row || (row.owner_user_id !== null && row.owner_user_id !== uid)) throw new ApiError('EXERCISE_NOT_FOUND')
  if (row.owner_user_id === null) throw new ApiError('EXERCISE_NOT_CUSTOM')
  return { name: row.name, archived: row.archived === 1, photo_id: row.photo_id }
}

const activeNames = (ctx: Ctx, uid: number, except = 0) =>
  ctx.db.all<{ name: string }>('SELECT name FROM exercises WHERE owner_user_id = ? AND archived_at IS NULL AND id != ?', uid, except).map((r) => r.name)

// The unique index folds the case of ASCII only.
function checkName(names: string[], name: string) {
  if (names.some((n) => n.toLowerCase() === name.toLowerCase())) throw new ApiError('EXERCISE_NAME_TAKEN', { name })
}
function checkRoom(names: string[]) {
  if (names.length >= MAX_CUSTOM) throw new ApiError('CUSTOM_EXERCISE_LIMIT', { limit: MAX_CUSTOM })
}

/** Makes an exercise, or with a `client_id` the user already used gives the one it made. Checks the slugs, the cap and the name. */
export function createCustomExercise(ctx: Ctx, uid: number, input: CustomExerciseInput): { id: number; created: boolean } {
  checkTaxonomy(input)
  const c = normalizeCustom(input)
  return ctx.db.tx(() => {
    const held = c.client_id ? ctx.db.get<{ id: number; owner_user_id: number }>('SELECT id, owner_user_id FROM exercises WHERE custom_uuid = ?', c.client_id) : undefined
    if (held?.owner_user_id === uid) return { id: held.id, created: false }
    // Another user's id is not given away: the row gets a fresh one.
    const uuid = held || !c.client_id ? crypto.randomUUID() : c.client_id
    const names = activeNames(ctx, uid)
    checkRoom(names)
    checkName(names, c.name)
    const { id } = ctx.db.run(
      `INSERT INTO exercises (name, muscle_group, secondary_muscles, category, equipment, description, instructions, tracking_type, owner_user_id, custom_uuid, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      c.name, c.muscle_group, JSON.stringify(c.secondary_muscles), c.category, c.equipment, c.description, JSON.stringify(c.instructions),
      c.tracking_type || defaultTrackingType(c.category), uid, uuid,
    )
    return { id, created: true }
  })
}

export function updateCustomExercise(ctx: Ctx, uid: number, id: number, input: CustomExerciseInput): void {
  checkTaxonomy(input)
  const c = normalizeCustom(input)
  ctx.db.tx(() => {
    ownExercise(ctx, uid, id)
    checkName(activeNames(ctx, uid, id), c.name)
    ctx.db.run(
      `UPDATE exercises SET name = ?, muscle_group = ?, secondary_muscles = ?, category = ?, equipment = ?, description = ?, instructions = ?,
         tracking_type = COALESCE(NULLIF(?, ''), tracking_type) WHERE id = ?`,
      c.name, c.muscle_group, JSON.stringify(c.secondary_muscles), c.category, c.equipment, c.description, JSON.stringify(c.instructions), c.tracking_type, id,
    )
  })
}

/** Hides it from lists and pickers. Workouts keep pointing at it. */
export function archiveExercise(ctx: Ctx, uid: number, id: number): void {
  ownExercise(ctx, uid, id)
  ctx.db.run('UPDATE exercises SET archived_at = CURRENT_TIMESTAMP WHERE id = ? AND archived_at IS NULL', id)
}

export function unarchiveExercise(ctx: Ctx, uid: number, id: number): void {
  ctx.db.tx(() => {
    const own = ownExercise(ctx, uid, id)
    if (!own.archived) return
    const names = activeNames(ctx, uid)
    checkRoom(names)
    checkName(names, own.name)
    ctx.db.run('UPDATE exercises SET archived_at = NULL, merged_into_id = NULL WHERE id = ?', id)
  })
}

// Both start at the user's rows: program_exercises has no index on its exercise.
const PROGRAM_ROWS = 'programs p CROSS JOIN program_exercises pe ON pe.program_id = p.id WHERE p.user_id = ?'
const workoutsWith = (ctx: Ctx, uid: number, id: number) =>
  ctx.db.get<{ n: number }>(
    'SELECT COUNT(DISTINCT w.id) AS n FROM workout_exercises we CROSS JOIN workouts w ON w.id = we.workout_id AND w.user_id = ? WHERE we.exercise_id = ?', uid, id,
  )!.n
const programDaysWith = (ctx: Ctx, uid: number, id: number) =>
  ctx.db.get<{ n: number }>(`SELECT COUNT(DISTINCT pe.program_day_id) AS n FROM ${PROGRAM_ROWS} AND pe.exercise_id = ?`, uid, id)!.n

/** How much of the user's own uses the exercise, and with `into` how many program days list both. The caller checks that they may see `id`. */
export function exerciseUsage(ctx: Ctx, uid: number, id: number, into: number) {
  return {
    workouts: workoutsWith(ctx, uid, id),
    program_days: programDaysWith(ctx, uid, id),
    shared_program_days: into <= 0 ? 0 : ctx.db.get<{ n: number }>(
      `SELECT COUNT(*) AS n FROM (SELECT 1 FROM ${PROGRAM_ROWS} AND pe.exercise_id IN (?, ?) GROUP BY pe.program_day_id HAVING COUNT(DISTINCT pe.exercise_id) = 2)`,
      uid, id, into,
    )!.n,
  }
}

/** Moves the user's workouts and programs from their exercise to another they can see, and archives the first. */
export function mergeExercise(ctx: Ctx, uid: number, from: number, into: number) {
  return ctx.db.tx(() => {
    ownExercise(ctx, uid, from)
    const target = ctx.db.get('SELECT 1 FROM exercises WHERE id = ? AND archived_at IS NULL AND (owner_user_id IS NULL OR owner_user_id = ?)', into, uid)
    if (from === into || !target) throw new ApiError('INVALID_MERGE_TARGET')
    const moved = { moved_workouts: workoutsWith(ctx, uid, from), moved_program_days: programDaysWith(ctx, uid, from) }
    ctx.db.run('UPDATE workout_exercises SET exercise_id = ? WHERE exercise_id = ? AND workout_id IN (SELECT id FROM workouts WHERE user_id = ?)', into, from, uid)
    ctx.db.run('UPDATE program_exercises SET exercise_id = ? WHERE exercise_id = ? AND program_id IN (SELECT id FROM programs WHERE user_id = ?)', into, from, uid)
    const combined = combineBlocks(ctx, uid, into)
    ctx.db.run('UPDATE exercises SET archived_at = CURRENT_TIMESTAMP, merged_into_id = ? WHERE id = ?', into, from)
    return { ...moved, combined_program_days: combined }
  })
}

/**
 * A program day that lists an exercise twice after a merge would start every workout with it
 * twice, so its blocks become one: the first keeps its place, settings and superset and takes the
 * sets of the others. Logged workouts stay as they are, an honest record. Gives the days changed.
 */
function combineBlocks(ctx: Ctx, uid: number, exerciseId: number): number {
  const { db } = ctx
  const days = new Map<number, { id: number; notes: string }[]>()
  const blocks = db.all<{ day: number; id: number; notes: string }>(
    `SELECT pe.program_day_id AS day, pe.id, pe.notes FROM ${PROGRAM_ROWS} AND pe.exercise_id = ? AND pe.program_day_id IS NOT NULL
     ORDER BY pe.program_day_id, pe.order_index, pe.id`, uid, exerciseId,
  )
  for (const b of blocks) days.set(b.day, [...(days.get(b.day) ?? []), b])
  let combined = 0
  for (const [day, [keep, ...drop]] of days) {
    if (!keep || !drop.length) continue
    combined++
    for (const { id } of drop) {
      const { last } = db.get<{ last: number }>('SELECT COALESCE(MAX(set_number), 0) AS last FROM program_sets WHERE program_exercise_id = ?', keep.id)!
      db.run('UPDATE program_sets SET program_exercise_id = ?, set_number = set_number + ? WHERE program_exercise_id = ?', keep.id, last, id)
      db.run('DELETE FROM program_exercises WHERE id = ?', id)
    }
    const notes = [keep, ...drop].find((b) => b.notes)?.notes ?? ''
    db.run('UPDATE program_exercises SET notes = ? WHERE id = ?', notes, keep.id)
    // A superset the dropped block was in may have one member left, which is none.
    db.run(
      `UPDATE program_exercises SET superset_group = NULL WHERE program_day_id = ? AND superset_group IN (
         SELECT superset_group FROM program_exercises WHERE program_day_id = ? GROUP BY superset_group HAVING COUNT(*) = 1)`, day, day,
    )
    const left = db.all<{ id: number }>('SELECT id FROM program_exercises WHERE program_day_id = ? ORDER BY order_index, id', day)
    left.forEach(({ id }, i) => db.run('UPDATE program_exercises SET order_index = ? WHERE id = ? AND order_index != ?', i, id, i))
  }
  return combined
}
