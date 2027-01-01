import { expect, test } from 'vitest'
import { yearWeeks } from '../src/stores/year-review.ts'
import { server } from './server.ts'

type Lift = { weight: number; reps: number; warmup?: boolean }

async function setup() {
  // The clock moves by days here.
  const s = server({ config: { jwtExpiry: 1e7 } })
  const u = await s.user()
  /** `blocks` are an exercise and its sets each. */
  const workout = (at: string, blocks: [number, ...Lift[]][] = [], o: { offset?: number; duration?: number; uid?: number } = {}) => {
    const id = s.ctx.db.run(
      "INSERT INTO workouts (user_id, name, duration, started_at, tz_offset_minutes) VALUES (?, 'w', ?, ?, ?)",
      o.uid ?? u.id, o.duration ?? 60, at.length === 10 ? `${at} 12:00:00` : at, o.offset ?? null).id
    for (const [exercise, ...lifts] of blocks) {
      const row = s.ctx.db.run('INSERT INTO workout_exercises (workout_id, exercise_id) VALUES (?, ?)', id, exercise).id
      for (const l of lifts) s.ctx.db.run('INSERT INTO sets (workout_exercise_id, reps, weight, is_warmup) VALUES (?, ?, ?, ?)', row, l.reps, l.weight, l.warmup ? 1 : 0)
    }
  }
  const review = async (query = '') => (await u.get(`/stats/year${query}`)).data
  return { s, u, workout, review }
}
const at = (weight: number, reps = 3): Lift => ({ weight, reps })
const filled = (counts: number[]) => Object.fromEntries(counts.map((n, i) => [i, n]).filter(([, n]) => n))

test('a year with nothing in it', async () => {
  const { review } = await setup()
  expect(await review()).toEqual({
    year: 2026, min_workouts: 10, eligible: false, workouts: 0, duration_seconds: 0, volume_lbs: 0, sets: 0, reps: 0, best_week_streak: 0, active_weeks: 0,
    weeks: Array(53).fill(0), months: Array(12).fill({ workouts: 0, volume_lbs: 0 }), weekdays: Array(7).fill(0), hours: Array(24).fill(0),
    top_exercises: [], muscles: [], records: { count: 0, top: [] },
  })
})

test('an odd year is this one', async () => {
  const { s, review } = await setup()
  for (const q of ['abc', '1999', '-5', '2028', '', '2026.5']) expect((await review(`?year=${q}`)).year).toBe(2026)
  for (const y of [2000, 2027]) expect((await review(`?year=${y}`)).year).toBe(y)
  s.ctx.db.run("UPDATE user_settings SET timezone = 'Asia/Jakarta'")
  s.setNow('2026-12-31T18:00:00Z')
  expect((await review()).year).toBe(2027)
})

test('a workout counts where and when it happened', async () => {
  const { workout, review } = await setup()
  workout('2026-12-31 23:30:00', [], { offset: 120, duration: 600 })
  workout('2027-01-01 01:00:00', [], { offset: -240, duration: 300 })
  const [a, b] = [await review('?year=2026'), await review('?year=2027')]
  // Thursday, 21:00 and Friday, 1:30.
  expect([a.workouts, a.duration_seconds, filled(a.hours), filled(a.weekdays), a.months[11].workouts, a.weeks[52]]).toEqual([1, 300, { 21: 1 }, { 3: 1 }, 1, 1])
  expect([b.workouts, b.duration_seconds, filled(b.hours), filled(b.weekdays), b.months[0].workouts, b.weeks[0]]).toEqual([1, 600, { 1: 1 }, { 4: 1 }, 1, 1])
})

test.each([
  [2024, 53, '2024-01-01'], [2023, 53, '2022-12-26'], [2026, 53, '2025-12-29'], [2012, 54, '2011-12-26'],
])('the weeks of %i', (year, weeks, monday) => {
  expect(yearWeeks(year)).toEqual({ monday, weeks })
})

test('weeks in a row', async () => {
  const { workout, review } = await setup()
  for (const d of ['01-01', '01-02', '01-08', '01-15', '01-29', '12-31']) workout(`2024-${d}`)
  const r = await review('?year=2024')
  expect(filled(r.weeks)).toEqual({ 0: 2, 1: 1, 2: 1, 4: 1, 52: 1 })
  expect([r.best_week_streak, r.active_weeks, r.eligible]).toEqual([3, 5, false])
  for (const d of ['03-01', '03-02', '03-03', '03-04']) workout(`2024-${d}`)
  expect((await review('?year=2024')).eligible).toBe(true)
})

test('only working sets count', async () => {
  const { s, workout, review } = await setup()
  const [bench, squat] = [s.exercise('Bench'), s.exercise('Squat', { muscle_group: 'quadriceps' })]
  workout('2026-03-02', [[bench, { weight: 100, reps: 5, warmup: true }, at(135, 5), at(135, 0), at(0, 10)], [squat, at(200, 1)]])
  const r = await review()
  expect([r.sets, r.reps, r.volume_lbs, r.months[2].volume_lbs]).toEqual([3, 16, 875, 875])
  expect(r.muscles).toEqual([{ muscle: 'chest', sets: 2 }, { muscle: 'quadriceps', sets: 1 }])
})

test('records are beaten marks, and the top is what was gained over the years before', async () => {
  const { s, workout, review } = await setup()
  const [squat, bench, row, fresh] = [s.exercise('Squat'), s.exercise('Bench'), s.exercise('Row'), s.exercise('Fresh')] as [number, number, number, number]
  // 2025 where it happened, 2026 in UTC.
  workout('2026-01-01 02:00:00', [[squat, at(225)], [bench, at(100)], [row, at(100)]], { offset: -300 })
  workout('2026-01-05', [[squat, at(245)], [bench, at(100)], [fresh, at(30)]])
  workout('2026-02-05', [[squat, at(275)], [bench, at(110)], [fresh, at(35)], [row, { weight: 500, reps: 1, warmup: true }]])
  workout('2026-03-05', [[squat, at(265)], [row, at(140)]])
  expect((await review()).records).toEqual({
    count: 5,
    top: [
      { exercise_id: squat, name: 'Squat', before_lbs: 225, best_lbs: 275, gain_lbs: 50 },
      { exercise_id: row, name: 'Row', before_lbs: 100, best_lbs: 140, gain_lbs: 40 },
      { exercise_id: bench, name: 'Bench', before_lbs: 100, best_lbs: 110, gain_lbs: 10 },
    ],
  })
})

test('the five exercises done most, one a workout, by name in the reader\'s language', async () => {
  const { s, workout, review } = await setup()
  const ids = ['A', 'B', 'C', 'D', 'E', 'F'].map((n) => s.exercise(n))
  s.ctx.db.run("INSERT INTO exercise_translations (exercise_id, locale, name) VALUES (?, 'es', 'Sentadilla')", ids[0]!)
  for (let d = 0; d < 6; d++) workout(`2026-05-0${d + 1}`, ids.slice(0, 6 - d).map((id) => [id, at(10)]))
  workout('2026-06-01', [[ids[0]!, at(10)], [ids[0]!, at(10)]])
  const names = async (q: string) => (await review(q)).top_exercises.map((e: any) => e.name)
  expect((await review()).top_exercises[0]).toEqual({ exercise_id: ids[0], name: 'A', workouts: 7, sets: 8 })
  expect(await names('')).toEqual(['A', 'B', 'C', 'D', 'E'])
  expect(await names('?locale=es-MX')).toEqual(['Sentadilla', 'B', 'C', 'D', 'E'])
})

test('another person\'s lifts are neither counted nor beaten', async () => {
  const { s, workout, review } = await setup()
  const bench = s.exercise('Bench')
  const uid = (await s.user()).id
  workout('2025-04-01', [[bench, at(50)]], { uid })
  workout('2026-04-01', [[bench, at(100)]], { uid })
  workout('2026-05-01', [[bench, at(60)]])
  const r = await review()
  expect([r.workouts, r.sets, r.records.count]).toEqual([1, 1, 0])
})
