import { expect, test } from 'vitest'
import { createWorkout, type WorkoutSetInput } from '../src/stores/workouts.ts'
import { server } from './server.ts'

/** Wednesday 16 December 2026, so this week began on the 14th. */
async function setup(now?: string) {
  const s = server({ now })
  const u = await s.user()
  const log = (started_at: string, exercises: [id: number, sets: WorkoutSetInput[]][], tz_offset_minutes = 0, uid = u.id) =>
    createWorkout(s.ctx, uid, { name: 'W', started_at, tz_offset_minutes, exercises: exercises.map(([exercise_id, sets]) => ({ exercise_id, sets })) })
  return { s, u, log, progress: async (query = '') => (await u.get(`/stats/progress${query}`)).data }
}

test('an account without workouts has its weeks, all empty', async () => {
  const { progress } = await setup()
  const p = await progress()
  expect(p.weeks).toHaveLength(12)
  expect([p.weeks[0], p.weeks[11]]).toEqual([{ start: '2026-09-28', sessions: 0, sets: 0, volume: 0 }, { start: '2026-12-14', sessions: 0, sets: 0, volume: 0 }])
  expect(p).toMatchObject({ sessions: 0, muscles: [], lifts: [] })
  for (const [query, count] of [['?weeks=1', 1], ['?weeks=104', 104], ['?weeks=105', 12], ['?weeks=0', 12], ['?weeks=x', 12]] as const) {
    expect((await progress(query)).weeks).toHaveLength(count)
  }
})

test('weeks count working sets and their volume, muscles those of this week', async () => {
  const { s, log, progress } = await setup()
  const bench = s.exercise('Bench')
  const row = s.exercise('Row', { muscle_group: 'back' })
  const plank = s.exercise('Plank hold', { muscle_group: 'abdominals', tracking_type: 'time' })
  log('2026-12-07T10:00:00Z', [[bench, [{ weight: 100, reps: 10 }, { weight: 50, reps: 10, is_warmup: true }]]])
  log('2026-12-14T10:00:00Z', [[row, [{ weight: 50.55, reps: 3 }, { weight: 60, reps: 1 }]], [plank, [{ duration: 60 }, {}]]])
  log('2026-12-15T10:00:00Z', [[bench, [{ weight: 100, reps: 5 }]]])
  log('2026-12-16T10:00:00Z', [])
  // Before the range, and planned for after it.
  log('2026-11-29T23:59:59Z', [[bench, [{ weight: 500, reps: 5 }]]])
  log('2026-12-21T00:00:00Z', [[bench, [{ weight: 500, reps: 5 }]]])
  const other = await s.user()
  log('2026-12-15T10:00:00Z', [[bench, [{ weight: 500, reps: 5 }]]], 0, other.id)
  const p = await progress('?weeks=3')
  expect(p.weeks).toEqual([
    { start: '2026-11-30', sessions: 0, sets: 0, volume: 0 },
    { start: '2026-12-07', sessions: 1, sets: 1, volume: 1000 },
    { start: '2026-12-14', sessions: 3, sets: 4, volume: 711.65 },
  ])
  expect(p.sessions).toBe(4)
  expect(p.muscles).toEqual([{ muscle: 'back', sets: 2 }, { muscle: 'abdominals', sets: 1 }, { muscle: 'chest', sets: 1 }])
  expect(p.lifts.map((l: any) => l.name)).toEqual(['Bench', 'Row'])
})

test('a workout is in the week it was where it happened, and this week is the one of the account', async () => {
  // Sunday evening in Los Angeles, Monday in UTC.
  const { s, u, log, progress } = await setup('2026-12-14T03:00:00Z')
  s.ctx.db.run("UPDATE user_settings SET timezone = 'America/Los_Angeles' WHERE user_id = ?", u.id)
  const bench = s.exercise('Bench')
  const set: [number, WorkoutSetInput[]][] = [[bench, [{ weight: 100, reps: 1 }]]]
  log('2026-12-14T02:00:00Z', set, -480)
  log('2026-12-06T16:00:00Z', set, 840) // Monday the 7th on Kiritimati
  log('2026-12-07T07:00:00Z', set, -480) // Sunday the 6th
  const p = await progress('?weeks=2')
  expect(p.weeks.map((w: any) => [w.start, w.sessions])).toEqual([['2026-11-30', 1], ['2026-12-07', 2]])
  expect(p.lifts[0].best.on).toBe('2026-12-07')
})

test('a lift has its best set and the best estimate of each week that has one', async () => {
  const { s, u, log, progress } = await setup()
  const bench = s.exercise('Bench')
  const pullUp = s.exercise('Pull up', { equipment: 'body-only' })
  s.ctx.db.run("INSERT INTO exercise_translations (exercise_id, locale, name) VALUES (?, 'es', 'Press')", bench)
  log('2026-12-01T10:00:00Z', [[bench, [{ weight: 200, reps: 1 }, { weight: 180, reps: 5 }]]]) // 200, 210
  log('2026-12-03T10:00:00Z', [[bench, [{ weight: 190, reps: 4 }, { weight: 195, reps: 13 }]]]) // 215.33, and past 12 reps no estimate
  log('2026-12-08T10:00:00Z', [[bench, [{ weight: 100, reps: 20 }]], [pullUp, [{ reps: 8 }, { weight: 25, reps: 5 }]]])
  log('2026-12-15T10:00:00Z', [[bench, [{ weight: 190, reps: 4 }, { weight: 300, reps: 1, is_warmup: true }]]])
  const { lifts } = await progress('?locale=es')
  expect(lifts).toEqual([
    { exercise_id: bench, name: 'Press', tracking_type: 'weight_reps', best: { weight: 190, reps: 4, on: '2026-12-03' },
      series: [{ week: '2026-11-30', e1rm: 215.33 }, { week: '2026-12-14', e1rm: 215.33 }] },
    { exercise_id: pullUp, name: 'Pull up', tracking_type: 'weight_reps', best: { weight: 0, reps: 8, on: '2026-12-08' }, series: [] },
  ])
  // Tracked some other way by this user, it is no lift.
  s.ctx.db.run("INSERT INTO exercise_tracking_overrides (user_id, exercise_id, tracking_type) VALUES (?, ?, 'reps')", u.id, bench)
  expect((await progress()).lifts.map((l: any) => l.name)).toEqual(['Pull up'])
})

test('the lifts are the eight trained in the most workouts', async () => {
  const { s, log, progress } = await setup()
  const ids = Array.from({ length: 10 }, (_, i) => s.exercise(`Lift ${i}`))
  const set = { weight: 100, reps: 5 }
  // Lift n is in n + 1 workouts, and lift 1 in one more with many sets: as many as lift 2, which has fewer sets.
  for (let day = 1; day <= 10; day++) log(`2026-12-${String(day).padStart(2, '0')}T10:00:00Z`, ids.filter((_, i) => i >= 10 - day).map((id) => [id, [set]]))
  log('2026-12-11T10:00:00Z', [[ids[1]!, Array(20).fill(set)]])
  expect((await progress()).lifts.map((l: any) => l.exercise_id)).toEqual([9, 8, 7, 6, 5, 4, 3, 1].map((i) => ids[i]))
})
