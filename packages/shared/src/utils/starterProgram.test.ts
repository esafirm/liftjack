import type { Exercise } from '../types'
import {
  STARTER_DAYS, STARTER_EQUIPMENT, STARTER_EXPERIENCES, STARTER_GOALS,
  starterProgram, starterProgramBody, starterSlugs, type StarterAnswers,
} from './starterProgram'

// The slugs the server's catalog is known to have.
const AVAILABLE = new Set(('barbell-squat goblet-squat leg-press romanian-deadlift barbell-deadlift hip-thrust walking-lunge '
  + 'bulgarian-split-squat leg-curl leg-extension standing-calf-raise barbell-bench-press dumbbell-bench-press incline-dumbbell-press '
  + 'pushup overhead-press dumbbell-shoulder-press lateral-raise face-pull barbell-row one-arm-dumbbell-row seated-cable-row lat-pulldown '
  + 'pullup inverted-row dumbbell-curl triceps-pushdown plank dead-bug glute-bridge kettlebell-swing bodyweight-squat reverse-lunge '
  + 'pike-pushup back-extension').split(' '))

const PUSH = ['barbell-bench-press', 'dumbbell-bench-press', 'incline-dumbbell-press', 'pushup', 'overhead-press', 'dumbbell-shoulder-press', 'pike-pushup']
const PULL = ['barbell-row', 'one-arm-dumbbell-row', 'seated-cable-row', 'lat-pulldown', 'pullup', 'inverted-row']
const LEGS = ['barbell-squat', 'goblet-squat', 'leg-press', 'romanian-deadlift', 'barbell-deadlift', 'hip-thrust', 'walking-lunge', 'bulgarian-split-squat', 'bodyweight-squat', 'reverse-lunge', 'glute-bridge']
const NEEDS_GYM = ['barbell-squat', 'leg-press', 'barbell-deadlift', 'hip-thrust', 'leg-curl', 'leg-extension', 'barbell-bench-press', 'incline-dumbbell-press', 'overhead-press', 'face-pull', 'barbell-row', 'seated-cable-row', 'lat-pulldown', 'pullup', 'triceps-pushdown']
const NEEDS_DUMBBELLS = ['goblet-squat', 'romanian-deadlift', 'dumbbell-bench-press', 'dumbbell-shoulder-press', 'lateral-raise', 'one-arm-dumbbell-row', 'dumbbell-curl', 'kettlebell-swing']

const ALL: StarterAnswers[] = STARTER_GOALS.flatMap((goal) => STARTER_EXPERIENCES.flatMap((experience) =>
  STARTER_DAYS.flatMap((days) => STARTER_EQUIPMENT.map((equipment) => ({ goal, experience, days, equipment })))))

const answers = (over: Partial<StarterAnswers> = {}): StarterAnswers => ({ goal: 'strength', experience: 'some', days: 3, equipment: 'gym', ...over })
const slugsOf = (day: { exercises: { slug: string }[] }) => day.exercises.map((e) => e.slug)
const has = (day: { exercises: { slug: string }[] }, of: string[]) => slugsOf(day).some((s) => of.includes(s))

describe('starterProgram', () => {
  it.each(ALL.map((a) => [Object.values(a).join(' '), a] as const))('makes a sound week for %s', (_, a) => {
    const week = starterProgram(a)
    expect(week).toHaveLength(a.days)
    expect(starterSlugs(week).filter((s) => !AVAILABLE.has(s))).toEqual([])
    for (const day of week) {
      expect(new Set(slugsOf(day)).size).toBe(day.exercises.length)
      expect(day.exercises).toHaveLength(a.experience === 'new' ? 5 : 6)
      if (day.kind !== 'lower') expect([has(day, PUSH), has(day, PULL)]).toEqual([true, true])
      if (day.kind !== 'upper') expect(has(day, LEGS)).toBe(true)
      for (const e of day.exercises) {
        expect(e.sets).toBeGreaterThanOrEqual(2)
        expect(e.sets).toBeLessThanOrEqual(4)
        // Exactly one of the two says what a set is.
        expect(e.reps > 0).toBe(e.seconds === 0)
      }
    }
    if (a.equipment !== 'gym') expect(starterSlugs(week).filter((s) => NEEDS_GYM.includes(s))).toEqual([])
    if (a.equipment === 'body') expect(starterSlugs(week).filter((s) => NEEDS_DUMBBELLS.includes(s))).toEqual([])
  })

  it('splits the week by the number of days', () => {
    const shape = (days: StarterAnswers['days']) => starterProgram(answers({ days })).map((d) => d.kind + (d.letter ?? ''))
    expect(shape(2)).toEqual(['fullA', 'fullB'])
    expect(shape(3)).toEqual(['fullA', 'fullB', 'fullC'])
    expect(shape(4)).toEqual(['upperA', 'lowerA', 'upperB', 'lowerB'])
    expect(shape(5)).toEqual(['upperA', 'lowerA', 'upperB', 'lowerB', 'full'])
  })

  it('sets reps and rest by the goal', () => {
    const squat = (goal: StarterAnswers['goal']) => starterProgram(answers({ goal }))[0].exercises[0]
    expect(squat('strength')).toMatchObject({ slug: 'barbell-squat', reps: 5, rest: 180 })
    expect(squat('muscle')).toMatchObject({ reps: 8, rest: 120 })
    expect(squat('general')).toMatchObject({ reps: 10, rest: 90 })
  })

  it('keeps sets of five to barbell lifts', () => {
    const [squat] = starterProgram(answers({ equipment: 'dumbbells' }))[0].exercises
    expect(squat).toMatchObject({ slug: 'goblet-squat', reps: 8 })
  })

  it('adds sets and reps with experience', () => {
    const sets = (experience: StarterAnswers['experience']) =>
      starterProgram(answers({ experience }))[0].exercises.reduce((n, e) => n + e.sets, 0)
    expect(sets('new')).toBeLessThan(sets('some'))
    expect(sets('some')).toBeLessThan(sets('experienced'))
    const pushups = (experience: StarterAnswers['experience']) =>
      starterProgram(answers({ experience, equipment: 'body' }))[0].exercises.find((e) => e.slug === 'pushup')!.reps
    expect([pushups('new'), pushups('some'), pushups('experienced')]).toEqual([5, 8, 10])
  })

  it('keeps the lifts that need practice away from a beginner', () => {
    const slugs = (experience: StarterAnswers['experience']) => STARTER_DAYS.flatMap((days) => starterSlugs(starterProgram(answers({ experience, days }))))
    for (const hard of ['barbell-deadlift', 'pullup', 'bulgarian-split-squat']) {
      expect(slugs('new')).not.toContain(hard)
      expect(slugs('some')).toContain(hard)
    }
  })

  it('has no more exercises in one plan than one request can ask for', () => {
    for (const a of ALL) expect(starterSlugs(starterProgram(a)).length).toBeLessThanOrEqual(60)
  })
})

describe('starterProgramBody', () => {
  const words = { name: 'My plan', day: (d: { kind: string }) => d.kind, note: (e: { note?: string }) => e.note ?? '' }
  const week = starterProgram(answers({ days: 2 }))
  const catalog = starterSlugs(week).map((slug, i) => ({ id: i + 1, slug, name: slug, tracking_type: slug === 'plank' ? 'time' : 'weight_reps' }) as unknown as Exercise)

  it('is a program the server takes, in order', () => {
    const body = starterProgramBody(week, catalog, words)!
    expect(body.days.map((d) => d.order_index)).toEqual([0, 1])
    const [squat] = body.days[0].exercises
    expect(squat).toMatchObject({ exercise_id: 1, rest_seconds: 180 })
    expect(squat.sets.map((s) => [s.set_number, s.target_reps, s.target_weight])).toEqual([[1, 5, 0], [2, 5, 0], [3, 5, 0]])
  })

  it('gives a timed exercise seconds and no reps', () => {
    const body = starterProgramBody(week, catalog, words)!
    const plank = body.days[0].exercises.find((e) => e.exercise_id === catalog.find((c) => c.slug === 'plank')!.id)!
    expect(plank.sets[0]).toMatchObject({ target_reps: 0, target_duration: 40 })
  })

  it('leaves out what the catalog lacks, and a day left empty', () => {
    const only = catalog.filter((e) => e.slug === 'barbell-squat')
    const body = starterProgramBody(week, only, words)!
    expect(body.days).toHaveLength(1)
    expect(body.days[0].exercises).toHaveLength(1)
    expect(starterProgramBody(week, [], words)).toBeNull()
  })
})
