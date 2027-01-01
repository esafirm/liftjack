import { barbell, ezBar } from './barbell.ts'
import { bodyweight } from './bodyweight.ts'
import { cable } from './cable.ts'
import { cardioFree, cardioMachine, cardioOther, foamRoll, stretches } from './cardio-stretch.ts'
import { dumbbell } from './dumbbell.ts'
import type { CatalogExercise } from './entry.ts'
import { machine } from './machine.ts'
import { band, exerciseBall, kettlebell, medicineBall, other } from './other.ts'

export type { CatalogExercise }

export const CATALOG: readonly CatalogExercise[] = [
  ...barbell, ...ezBar, ...dumbbell, ...machine, ...cable, ...kettlebell, ...band, ...bodyweight,
  ...medicineBall, ...exerciseBall, ...other, ...cardioFree, ...cardioMachine, ...cardioOther, ...stretches, ...foamRoll,
]
