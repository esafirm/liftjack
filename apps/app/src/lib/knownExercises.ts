import type { Exercise } from '@liftjack/shared'

// The exercises whose rows were pressed, so their page has its picture, name and muscles the
// moment it opens. It asks the server for the rest.
const known = new Map<number, Exercise>()

export const rememberExercise = (exercise: Exercise | undefined) => {
  if (exercise) known.set(exercise.id, exercise)
}
export const knownExercise = (id: number) => known.get(id) ?? null
