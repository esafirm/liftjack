import type { Set, Workout, WorkoutExercise } from '../types'
import { countsForWeightStats } from './trackingType'

// Training volume = Σ reps × weight, in lbs.
//
// Warm-up sets don't count, as on the server. A missing reps or weight counts as 0: a NaN would
// poison the sum, and crashes react-native-svg where a chart draws it.
// Only sets that count for weight stats carry volume: a timed set with a weight on it is not reps x weight.
const setVolume = (s: Set): number =>
  countsForWeightStats(s) ? (Number(s.reps) || 0) * (Number(s.weight) || 0) : 0

export const exerciseVolume = (sets: Set[] | undefined | null): number =>
  (sets ?? []).reduce((total, s) => total + setVolume(s), 0)

export const calcVolume = (w: Pick<Workout, 'exercises'> | undefined | null): number =>
  (w?.exercises ?? []).reduce(
    (total: number, ex: WorkoutExercise) => total + exerciseVolume(ex.sets),
    0,
  )

// Working sets — warm-ups excluded, same rule as the volume above.
//
// This exists so a workout card cannot contradict itself. The stat strip shows a set
// count next to a volume; counting every set while summing only the working ones reads
// as "12 sets · 4,200 lb" where the number came from 8 of them. Whatever the filter is,
// both figures have to apply it.
export const countWorkingSets = (w: Pick<Workout, 'exercises'> | undefined | null): number =>
  (w?.exercises ?? []).reduce(
    (n: number, ex: WorkoutExercise) => n + (ex.sets ?? []).filter((s) => !s.is_warmup).length,
    0,
  )

// Distance covered in working sets, in meters. Warm-ups are excluded like volume.
export const exerciseDistance = (sets: Set[] | undefined | null): number =>
  (sets ?? []).reduce((total, s) => total + (s.is_warmup ? 0 : Number(s.distance) || 0), 0)

export const workoutDistance = (w: Pick<Workout, 'exercises'> | undefined | null): number =>
  (w?.exercises ?? []).reduce((total: number, ex: WorkoutExercise) => total + exerciseDistance(ex.sets), 0)
