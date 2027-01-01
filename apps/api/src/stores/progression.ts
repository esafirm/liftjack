import type { Ctx } from '../context.ts'
import { chunks, marks } from '../db.ts'
import { createWorkout, resolveExercises, savedUnder, type WorkoutInput } from './workouts.ts'

/** Absorbs the drift of a weight that went through kg and back. */
const EPS = 1e-6

type Best = { weight: number; reps: number }
/** What the finish screen says about the targets a workout beat. */
export type Progression = { program_id: number; program_name: string; count: number; is_pr: boolean }

/** Saves a finished workout and, when it came from a routine, suggests higher targets for the sets that beat theirs. */
export function finishWorkout(ctx: Ctx, uid: number, input: WorkoutInput): { id: number; created: boolean; progression?: Progression } {
  const saved = savedUnder(ctx, uid, input.client_id)
  if (saved !== undefined) return { id: saved, created: false }
  const { program_id } = input
  // Resolved first, so the best of a merged exercise is found where its history went.
  const exercises = resolveExercises(ctx, uid, input.exercises ?? [])
  const logged = program_id === undefined ? [] : exercises.flatMap((e) =>
    (e.sets ?? []).filter((s) => s.program_set_id !== undefined && !s.is_warmup)
      .map((s) => ({ exercise: e.exercise_id, set: s.program_set_id!, weight: s.weight ?? 0, reps: s.reps ?? 0 })))
  // Read before the insert, or every set would be measured against itself.
  const before = bests(ctx, uid, logged.map((l) => l.exercise))
  const result = createWorkout(ctx, uid, { ...input, exercises })
  if (!logged.length) return result
  try {
    const progression = ctx.db.tx(() => suggest(ctx, uid, program_id!, logged.map((l) => ({ ...l, isPr: beats(l, before.get(l.exercise)) }))))
    return { ...result, progression }
  } catch (err) {
    // The workout is saved by now, and a suggestion isn't worth telling the user it failed.
    console.error('progression:', err)
    return result
  }
}

const beats = (set: Best, best: Best | undefined) =>
  !best || set.weight > best.weight + EPS || (set.weight >= best.weight - EPS && set.reps > best.reps)

/** The heaviest working set of each exercise, the one with the most reps at that weight. */
function bests(ctx: Ctx, uid: number, exercises: number[]): Map<number, Best> {
  const out = new Map<number, Best>()
  for (const ids of chunks([...new Set(exercises)])) {
    // CROSS JOIN keeps the order: an exercise's rows are few beside all the sets a user has.
    const rows = ctx.db.all<Best & { id: number }>(
      `SELECT we.exercise_id AS id, s.weight, MAX(s.reps) AS reps
       FROM workout_exercises we CROSS JOIN workouts w ON w.id = we.workout_id CROSS JOIN sets s ON s.workout_exercise_id = we.id
       WHERE we.exercise_id IN (${marks(ids.length)}) AND w.user_id = ? AND s.is_warmup = 0 AND s.weight > 0
       GROUP BY we.exercise_id, s.weight ORDER BY s.weight`, ...ids, uid)
    for (const { id, ...best } of rows) out.set(id, best)
  }
  return out
}

/** Only ever upward: heavier takes the reps done at it, the same weight takes more reps, and a deload changes nothing. */
function raised(target: Best, { weight, reps }: Best): Best | undefined {
  if (weight > target.weight + EPS) return { weight, reps }
  if (weight >= target.weight - EPS && reps > target.reps) return { weight: target.weight, reps }
}

/** Stages suggestions the user accepts on the routine. Sets that left the routine are skipped, another user's are never found. */
function suggest(ctx: Ctx, uid: number, programId: number, logged: (Best & { set: number; isPr: boolean })[]): Progression | undefined {
  const program = ctx.db.get<{ name: string }>('SELECT name FROM programs WHERE id = ? AND user_id = ?', programId, uid)
  if (!program) return
  const targets = new Map<number, Best>()
  for (const ids of chunks([...new Set(logged.map((l) => l.set))])) {
    // A pending suggestion counts as the target, so a lesser set can't replace a better one nobody has accepted yet.
    const rows = ctx.db.all<Best & { id: number }>(
      `SELECT s.id, COALESCE(s.suggested_weight, s.target_weight) AS weight, COALESCE(s.suggested_reps, s.target_reps) AS reps
       FROM program_sets s JOIN program_exercises pe ON pe.id = s.program_exercise_id
       WHERE s.id IN (${marks(ids.length)}) AND pe.program_id = ?`, ...ids, programId)
    for (const { id, ...target } of rows) targets.set(id, target)
  }
  let count = 0
  let is_pr = false
  for (const set of logged) {
    const target = targets.get(set.set)
    const next = target && raised(target, set)
    if (!next) continue
    ctx.db.run('UPDATE program_sets SET suggested_weight = ?, suggested_reps = ?, suggested_is_pr = ? WHERE id = ?', next.weight, next.reps, set.isPr ? 1 : 0, set.set)
    targets.set(set.set, next)
    count++
    is_pr ||= set.isPr
  }
  return count ? { program_id: programId, program_name: program.name, count, is_pr } : undefined
}
