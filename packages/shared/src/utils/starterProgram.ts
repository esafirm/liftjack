// The program a new account is offered after onboarding. Exercises are named by their catalog
// slug, so the plan is made without a request and resolved with GET /exercises?slugs=.
import type { Exercise } from '../types'
import { trackingTypeOf } from './trackingType'

export const STARTER_GOALS = ['strength', 'muscle', 'general'] as const
export const STARTER_EXPERIENCES = ['new', 'some', 'experienced'] as const
export const STARTER_DAYS = [2, 3, 4, 5] as const
export const STARTER_EQUIPMENT = ['gym', 'dumbbells', 'body'] as const

export type StarterGoal = (typeof STARTER_GOALS)[number]
export type StarterExperience = (typeof STARTER_EXPERIENCES)[number]
export type StarterDayCount = (typeof STARTER_DAYS)[number]
export type StarterEquipment = (typeof STARTER_EQUIPMENT)[number]

export interface StarterAnswers {
  goal: StarterGoal
  experience: StarterExperience
  days: StarterDayCount
  equipment: StarterEquipment
}

// What a skipped question counts as: the gentlest plan that suits most people.
export const STARTER_DEFAULTS: StarterAnswers = { goal: 'general', experience: 'new', days: 3, equipment: 'gym' }

export type StarterNote = 'perSide' | 'eachLeg' | 'eachArm' | 'tableRow'

export interface StarterExercise {
  slug: string
  sets: number
  /** Reps of a set, 0 for a hold. */
  reps: number
  /** Seconds of a hold, 0 for anything counted in reps. */
  seconds: number
  rest: number
  note?: StarterNote
}

export interface StarterDay {
  kind: 'full' | 'upper' | 'lower'
  /** Tells days of one kind apart ("Upper B"). Absent when there is only one of its kind. */
  letter?: 'A' | 'B' | 'C'
  exercises: StarterExercise[]
}

// main: the lift the day is built on. assist: the same muscles from another angle. small: one
// joint, light. core: trunk work, which the goal does not change.
type Role = 'main' | 'assist' | 'small' | 'core'
type Slot = [slug: string, role: Role]
type Templates = Record<'fullA' | 'fullB' | 'fullC' | 'upperA' | 'lowerA' | 'upperB' | 'lowerB', Slot[]>

// Most important first: a beginner gets the first five, so each five must be a whole session.
const TEMPLATES: Record<StarterEquipment, Templates> = {
  gym: {
    fullA: [['barbell-squat', 'main'], ['barbell-bench-press', 'main'], ['barbell-row', 'assist'], ['leg-curl', 'small'], ['plank', 'core'], ['dumbbell-curl', 'small']],
    fullB: [['barbell-deadlift', 'main'], ['overhead-press', 'main'], ['lat-pulldown', 'assist'], ['leg-press', 'assist'], ['dead-bug', 'core'], ['triceps-pushdown', 'small']],
    fullC: [['barbell-squat', 'main'], ['incline-dumbbell-press', 'assist'], ['seated-cable-row', 'assist'], ['hip-thrust', 'assist'], ['plank', 'core'], ['face-pull', 'small']],
    upperA: [['barbell-bench-press', 'main'], ['barbell-row', 'main'], ['dumbbell-shoulder-press', 'assist'], ['lat-pulldown', 'assist'], ['triceps-pushdown', 'small'], ['dumbbell-curl', 'small']],
    lowerA: [['barbell-squat', 'main'], ['romanian-deadlift', 'assist'], ['leg-press', 'assist'], ['standing-calf-raise', 'small'], ['plank', 'core'], ['leg-curl', 'small']],
    upperB: [['overhead-press', 'main'], ['pullup', 'main'], ['incline-dumbbell-press', 'assist'], ['seated-cable-row', 'assist'], ['face-pull', 'small'], ['lateral-raise', 'small']],
    lowerB: [['barbell-deadlift', 'main'], ['bulgarian-split-squat', 'assist'], ['hip-thrust', 'assist'], ['leg-extension', 'small'], ['dead-bug', 'core'], ['standing-calf-raise', 'small']],
  },
  dumbbells: {
    fullA: [['goblet-squat', 'main'], ['dumbbell-bench-press', 'main'], ['one-arm-dumbbell-row', 'assist'], ['romanian-deadlift', 'assist'], ['plank', 'core'], ['dumbbell-curl', 'small']],
    fullB: [['romanian-deadlift', 'main'], ['dumbbell-shoulder-press', 'main'], ['one-arm-dumbbell-row', 'assist'], ['walking-lunge', 'assist'], ['dead-bug', 'core'], ['lateral-raise', 'small']],
    fullC: [['bulgarian-split-squat', 'main'], ['pushup', 'assist'], ['one-arm-dumbbell-row', 'assist'], ['glute-bridge', 'assist'], ['plank', 'core'], ['standing-calf-raise', 'small']],
    upperA: [['dumbbell-bench-press', 'main'], ['one-arm-dumbbell-row', 'main'], ['dumbbell-shoulder-press', 'assist'], ['dumbbell-curl', 'small'], ['lateral-raise', 'small'], ['pushup', 'assist']],
    lowerA: [['goblet-squat', 'main'], ['romanian-deadlift', 'main'], ['walking-lunge', 'assist'], ['standing-calf-raise', 'small'], ['plank', 'core'], ['glute-bridge', 'small']],
    upperB: [['dumbbell-shoulder-press', 'main'], ['one-arm-dumbbell-row', 'main'], ['dumbbell-bench-press', 'assist'], ['lateral-raise', 'small'], ['dumbbell-curl', 'small'], ['pushup', 'assist']],
    lowerB: [['bulgarian-split-squat', 'main'], ['romanian-deadlift', 'main'], ['goblet-squat', 'assist'], ['glute-bridge', 'small'], ['dead-bug', 'core'], ['standing-calf-raise', 'small']],
  },
  body: {
    fullA: [['bodyweight-squat', 'main'], ['pushup', 'main'], ['inverted-row', 'assist'], ['glute-bridge', 'assist'], ['plank', 'core'], ['walking-lunge', 'assist']],
    fullB: [['reverse-lunge', 'main'], ['pike-pushup', 'main'], ['inverted-row', 'assist'], ['back-extension', 'assist'], ['dead-bug', 'core'], ['standing-calf-raise', 'small']],
    fullC: [['bulgarian-split-squat', 'main'], ['pushup', 'main'], ['inverted-row', 'assist'], ['glute-bridge', 'assist'], ['plank', 'core'], ['standing-calf-raise', 'small']],
    upperA: [['pushup', 'main'], ['inverted-row', 'main'], ['pike-pushup', 'assist'], ['back-extension', 'assist'], ['plank', 'core'], ['dead-bug', 'core']],
    lowerA: [['bodyweight-squat', 'main'], ['walking-lunge', 'assist'], ['glute-bridge', 'assist'], ['standing-calf-raise', 'small'], ['dead-bug', 'core'], ['bulgarian-split-squat', 'assist']],
    upperB: [['pike-pushup', 'main'], ['inverted-row', 'main'], ['pushup', 'assist'], ['back-extension', 'assist'], ['dead-bug', 'core'], ['plank', 'core']],
    lowerB: [['bulgarian-split-squat', 'main'], ['bodyweight-squat', 'assist'], ['glute-bridge', 'assist'], ['standing-calf-raise', 'small'], ['plank', 'core'], ['walking-lunge', 'assist']],
  },
}

// Lifts that ask for practice first, and what trains the same thing without it.
const EASIER: Record<string, string> = {
  'barbell-deadlift': 'romanian-deadlift',
  'bulgarian-split-squat': 'reverse-lunge',
  pullup: 'lat-pulldown',
}

// Only these are loaded in steps small enough for sets of five.
const BARBELL = new Set(['barbell-squat', 'barbell-deadlift', 'barbell-bench-press', 'barbell-row', 'overhead-press'])

// Moved by body weight alone, so the reps follow what a person can do and not the goal.
const BODY_REPS: Record<StarterExperience, { hard: number; usual: number }> = {
  new: { hard: 5, usual: 10 },
  some: { hard: 8, usual: 15 },
  experienced: { hard: 10, usual: 20 },
}
const HARD_BODY = new Set(['pullup', 'inverted-row', 'pike-pushup', 'pushup'])
const ALWAYS_BODY = new Set(['pullup', 'inverted-row', 'pike-pushup', 'pushup', 'bodyweight-squat', 'back-extension'])

const HOLD_SECONDS: Record<StarterExperience, number> = { new: 20, some: 40, experienced: 60 }
const DEAD_BUG_REPS: Record<StarterExperience, number> = { new: 8, some: 10, experienced: 12 }

const REPS: Record<StarterGoal, Record<Exclude<Role, 'core'>, number>> = {
  strength: { main: 8, assist: 8, small: 12 },
  muscle: { main: 8, assist: 10, small: 12 },
  general: { main: 10, assist: 12, small: 15 },
}

const REST: Record<StarterGoal, Record<Role, number>> = {
  strength: { main: 180, assist: 120, small: 75, core: 60 },
  muscle: { main: 120, assist: 90, small: 60, core: 60 },
  general: { main: 90, assist: 75, small: 60, core: 45 },
}

const SETS: Record<StarterExperience, Record<Role, number>> = {
  new: { main: 3, assist: 2, small: 2, core: 2 },
  some: { main: 3, assist: 3, small: 3, core: 3 },
  experienced: { main: 4, assist: 3, small: 3, core: 3 },
}

const NOTES: Record<string, StarterNote> = {
  'dead-bug': 'perSide',
  'walking-lunge': 'eachLeg',
  'reverse-lunge': 'eachLeg',
  'bulgarian-split-squat': 'eachLeg',
  'one-arm-dumbbell-row': 'eachArm',
  'inverted-row': 'tableRow',
}

const exerciseFor = ([slug, role]: Slot, { goal, experience, equipment }: StarterAnswers): StarterExercise => {
  const note = NOTES[slug]
  const base = { slug, sets: SETS[experience][role], rest: REST[goal][role], ...(note ? { note } : {}) }
  if (slug === 'plank') return { ...base, reps: 0, seconds: HOLD_SECONDS[experience] }
  if (slug === 'dead-bug') return { ...base, reps: DEAD_BUG_REPS[experience], seconds: 0 }
  if (equipment === 'body' || ALWAYS_BODY.has(slug)) {
    const reps = BODY_REPS[experience][HARD_BODY.has(slug) ? 'hard' : 'usual']
    return { ...base, reps, seconds: 0 }
  }
  const heavy = goal === 'strength' && role === 'main' && BARBELL.has(slug)
  return { ...base, reps: heavy ? 5 : REPS[goal][role as Exclude<Role, 'core'>], seconds: 0 }
}

const WEEKS: Record<StarterDayCount, (keyof Templates)[]> = {
  2: ['fullA', 'fullB'],
  3: ['fullA', 'fullB', 'fullC'],
  4: ['upperA', 'lowerA', 'upperB', 'lowerB'],
  5: ['upperA', 'lowerA', 'upperB', 'lowerB', 'fullC'],
}

// Full body for two or three days, upper and lower for four, and a lighter full-body day on top
// for five, when every muscle has already been trained twice.
export function starterProgram(answers: StarterAnswers): StarterDay[] {
  const { experience, days, equipment } = answers
  const beginner = experience === 'new'
  return WEEKS[days].map((name) => {
    const lighter = days === 5 && name === 'fullC'
    const slots = TEMPLATES[equipment][name].slice(0, beginner ? 5 : 6).map(([slug, role]): Slot => [
      (beginner && EASIER[slug]) || slug,
      lighter && role === 'main' ? 'assist' : role,
    ])
    const kind = name.slice(0, -1) as StarterDay['kind']
    return {
      kind,
      ...(lighter ? {} : { letter: name.slice(-1) as StarterDay['letter'] }),
      exercises: slots.map((slot) => exerciseFor(slot, answers)),
    }
  })
}

export const starterSlugs = (days: StarterDay[]): string[] =>
  [...new Set(days.flatMap((d) => d.exercises.map((e) => e.slug)))]

// The body of POST /programs for a plan, with the day names and exercise notes worded by the
// caller. An exercise the catalog does not have is left out, and so is a day left with none. Null
// when nothing could be resolved.
export function starterProgramBody(
  days: StarterDay[],
  exercises: Exercise[],
  words: { name: string; day: (day: StarterDay) => string; note: (exercise: StarterExercise) => string },
) {
  const bySlug = new Map(exercises.map((e) => [e.slug, e]))
  const kept = days
    .map((day) => ({
      day,
      found: day.exercises.flatMap((e) => {
        const exercise = bySlug.get(e.slug)
        return exercise ? [{ e, exercise }] : []
      }),
    }))
    .filter(({ found }) => found.length > 0)
  if (kept.length === 0) return null
  return {
    name: words.name,
    notes: '',
    days: kept.map(({ day, found }, order_index) => ({
      order_index,
      is_rest_day: false,
      name: words.day(day),
      exercises: found.map(({ e, exercise }) => {
        // A hold only fits an exercise that is timed for this person.
        const type = trackingTypeOf(exercise)
        const timed = type === 'time' || type === 'time_weight'
        return {
          exercise_id: exercise.id,
          notes: words.note(e),
          rest_seconds: e.rest,
          superset_group: null,
          sets: Array.from({ length: e.sets }, (_, i) => ({
            set_number: i + 1,
            target_reps: timed ? 0 : e.reps,
            target_weight: 0,
            target_duration: timed ? e.seconds : 0,
          })),
        }
      }),
    })),
  }
}
