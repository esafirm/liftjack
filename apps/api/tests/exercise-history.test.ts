import { expect, test } from 'vitest'
import { server } from './server.ts'

type Set = [weight: number, reps: number, warmup?: 'warmup']

/** A user with one exercise, and workouts of it: each list of sets is a block of its own. */
async function fixture(equipment = 'barbell') {
  const s = server({ now: '2026-06-30T12:00:00Z' })
  const u = await s.user()
  const ex = s.exercise('Qlift', { equipment })
  const workout = (at: string, blocks: Set[][], { offset = 0, uid = u.id, exercise = ex }: { offset?: number | null; uid?: number; exercise?: number } = {}) => {
    const { run } = s.ctx.db
    const w = run("INSERT INTO workouts (user_id, name, started_at, tz_offset_minutes) VALUES (?, 'W', ?, ?)", uid, at.length === 10 ? `${at} 12:00:00` : at, offset).id
    blocks.forEach((sets, b) => {
      const we = run('INSERT INTO workout_exercises (workout_id, exercise_id, order_index) VALUES (?, ?, ?)', w, exercise, b).id
      sets.forEach(([weight, reps, warmup], i) => run('INSERT INTO sets (workout_exercise_id, set_number, reps, weight, is_warmup) VALUES (?, ?, ?, ?, ?)', we, i + 1, reps, weight, warmup ? 1 : 0))
    })
    return w
  }
  const get = async (path: string) => (await u.get(`/exercises/${ex}/${path}`)).data
  return { s, u, ex, workout, get }
}

test('the summary of a weighted exercise', async () => {
  const f = await fixture()
  const w1 = f.workout('2026-01-01', [[[100, 5], [80, 12]]])
  const w2 = f.workout('2026-06-10', [[[300, 5, 'warmup'], [125, 6], [0, 20], [200, 0]], [[60, 8]]], { offset: null })
  const at1 = { workout_id: w1, started_at: '2026-01-01T12:00:00Z', tz_offset_minutes: 0 }
  const at2 = { workout_id: w2, started_at: '2026-06-10T12:00:00Z' }
  const last = { ...at2, name: 'W', sets: [{ weight: 125, reps: 6 }, { weight: 0, reps: 20 }, { weight: 60, reps: 8 }], is_record: true }
  expect(await f.get('summary')).toEqual({
    workouts: 2, bodyweight: false, last, est_1rm: 150, best_set: { weight: 125, reps: 6, ...at2 },
    records: [
      ...[1, 3, 5].map((reps) => ({ reps, weight: 125, ...at2, is_new: true })),
      ...[8, 10, 12].map((reps) => ({ reps, weight: 80, ...at1, is_new: false })),
    ],
    bodyweight_records: null, recent: [last, { ...at1, name: 'W', sets: [{ weight: 100, reps: 5 }, { weight: 80, reps: 12 }], is_record: true }],
    record_workout_ids: [w1, w2], range_counts: { 30: 1, 90: 1, 365: 2, all: 2 },
  })
})

test('the estimate stops at 12 reps, ties go to the heavier set, and one workout is nothing new', async () => {
  const f = await fixture()
  f.workout('2026-01-01', [[[100, 10], [50, 13], [200, 20]]])
  expect(await f.get('summary')).toMatchObject({ est_1rm: 133.33, best_set: { weight: 100, reps: 10 }, records: Array(6).fill({ weight: 200, is_new: false }) })
  const g = await fixture()
  g.workout('2026-01-01', [[[40, 15], [60, 13]]])
  expect(await g.get('summary')).toMatchObject({ est_1rm: null, best_set: { weight: 60, reps: 13 } })
  const h = await fixture()
  h.workout('2026-01-01', [[[90, 3], [99, 1]]])
  expect((await h.get('summary')).best_set.weight).toBe(99)
})

test('a bodyweight exercise, by its equipment or by what was logged', async () => {
  const f = await fixture('Body-Only ')
  const w1 = f.workout('2026-01-01', [[[0, 12], [0, 10]]])
  const w2 = f.workout('2026-01-08', [[[25, 8], [0, 9]]])
  const w3 = f.workout('2026-01-15', [[[0, 5]]])
  const s = await f.get('summary')
  expect(s).toMatchObject({
    bodyweight: true, records: [], est_1rm: null, best_set: { reps: 12, workout_id: w1 }, last: { workout_id: w3, is_record: false }, record_workout_ids: [w1, w2],
    bodyweight_records: { best_reps: { value: 12, workout_id: w1, is_new: false }, best_total_reps: { value: 22, workout_id: w1 }, max_added: { value: 25, workout_id: w2 } },
  })
  expect((await f.get('progress')).points[1]).toMatchObject({ est_1rm: null, max_weight: 0, max_added: 25, best_reps: 9, total_reps: 17, volume: 200 })
  const g = await fixture()
  g.workout('2026-01-01', [[[0, 10]]])
  expect(await g.get('summary')).toMatchObject({ bodyweight: true, bodyweight_records: { best_reps: { value: 10 }, max_added: null } })
  const h = await fixture('')
  h.workout('2026-01-01', [[[20, 5]]])
  expect((await h.get('summary')).bodyweight).toBe(false)
})

test('nothing logged yet', async () => {
  const f = await fixture()
  f.workout('2026-01-01', [[[300, 5, 'warmup'], [0, 0]]])
  const none = { workout_id: null, started_at: null, weight: null, is_new: false }
  expect(await f.get('summary')).toEqual({
    workouts: 0, bodyweight: false, last: null, best_set: null, est_1rm: null, bodyweight_records: null, recent: [], record_workout_ids: [],
    records: [1, 3, 5, 8, 10, 12].map((reps) => ({ reps, ...none })), range_counts: { 30: 0, 90: 0, 365: 0, all: 0 },
  })
  expect(await f.get('progress')).toEqual({ bucket: 'workout', points: [], last_started_at: null })
  expect(await f.get('workouts')).toEqual([])
  expect((await f.u.get(`/exercises/${f.ex}/prs`)).body).toEqual({ data: null })
  expect(await (await fixture('body-only')).get('summary')).toMatchObject({ bodyweight_records: { best_reps: null, best_total_reps: null, max_added: null } })
})

test('progress is a point per workout, cut by the day it was where it happened', async () => {
  const f = await fixture()
  // 1 June in UTC, 31 May there: 30 days before the 30th is the 31st.
  const w = f.workout('2026-06-01 02:00:00', [[[100, 10], [110, 8]]], { offset: -300 })
  const early = f.workout('2026-05-31 02:00:00', [[[90, 5]]], { offset: -300 })
  const all = await f.get('progress')
  expect(all).toMatchObject({ bucket: 'workout', last_started_at: '2026-06-01T02:00:00Z', last_tz_offset_minutes: -300 })
  expect(all.points.map((p: any) => p.workout_id)).toEqual([early, w])
  const cut = await f.get('progress?days=30')
  expect(cut.points).toEqual([{
    workout_id: w, name: 'W', started_at: '2026-06-01T02:00:00Z', tz_offset_minutes: -300, sets: [{ weight: 100, reps: 10 }, { weight: 110, reps: 8 }],
    est_1rm: 139.33, max_weight: 110, volume: 1880, best_reps: 10, total_reps: 18, max_added: 0, is_record: true, count: 1,
  }])
  expect((await f.get('summary')).range_counts).toEqual({ 30: 1, 90: 2, 365: 2, all: 2 })
  expect(await f.get('progress?days=1')).toMatchObject({ points: [], last_started_at: '2026-06-01T02:00:00Z' })
  for (const bad of ['0', 'abc', '99999', '-5']) expect((await f.get(`progress?days=${bad}`)).points).toHaveLength(2)
})

const DAY = 86_400_000
const on = (start: string, n: number) => new Date(Date.parse(start) + n * DAY).toISOString().slice(0, 10)

test('past 150 points progress goes by week, then by month', async () => {
  const f = await fixture()
  for (let i = 0; i < 150; i++) f.workout(on('2024-01-02', i), [[[100 + (i % 7), 5]]])
  expect(await f.get('progress')).toMatchObject({ bucket: 'workout', points: { length: 150 } })
  // Sunday evening in UTC is Monday there, so it opens the first week: 1 January 2024 was a Monday.
  f.workout('2023-12-31 23:30:00', [[[90, 20]]], { offset: 120 })
  const { bucket, points } = await f.get('progress')
  expect([bucket, points.length, points[0].bucket_day, points[0].count]).toEqual(['week', 22, '2024-01-01', 7])
  // The best workout stands for the week, the numbers are the best of any.
  expect(points[0]).toMatchObject({ max_weight: 105, sets: [{ weight: 105, reps: 5 }], best_reps: 20, volume: 1800, est_1rm: 122.5, is_record: true })
  expect(points.reduce((n: number, p: any) => n + p.count, 0)).toBe(151)

  const g = await fixture()
  for (let i = 0; i < 160; i++) g.workout(on('2020-01-01', i * 8), [[[100, 5]]])
  const months = await g.get('progress')
  expect([months.bucket, months.points[0].bucket_day, months.points[1].bucket_day]).toEqual(['month', '2020-01-01', '2020-02-01'])
})

test('the list of workouts pages from the newest', async () => {
  const f = await fixture()
  const ids = Array.from({ length: 25 }, (_, i) => f.workout(on('2026-01-01', i), [[[100, 5]]]))
  f.workout('2026-02-20', [[[50, 5, 'warmup']]])
  const page = async (q = '') => (await f.get(`workouts${q}`)).map((w: any) => w.workout_id)
  const newest = ids.toReversed()
  expect(await page()).toEqual(newest.slice(0, 20))
  expect(await page('?offset=20&limit=10')).toEqual(newest.slice(20))
  for (const q of ['?limit=51', '?limit=0', '?offset=-1', '?offset=x']) expect(await page(q)).toEqual(newest.slice(0, 20))
  for (const q of ['?offset=2147483648', '?offset=99999999999999999999']) expect(await page(q)).toEqual([])
  expect((await f.get('workouts?offset=24'))[0].is_record).toBe(true)
})

test('the record and the short history', async () => {
  const f = await fixture()
  const w = f.workout('2026-01-01', [[[100, 5], [100, 6], [200, 5, 'warmup']]])
  f.workout('2026-01-02', [[[90, 10], [0, 5]]])
  f.workout('2026-01-03', [[[500, 1]]], { uid: (await f.s.user()).id })
  expect(await f.get('prs')).toEqual({ weight: 100, reps: 6, estimated_1rm: 120, date: '2026-01-01T12:00:00Z', workout_id: w })
  expect(await f.get('history')).toEqual([
    { date: '2026-01-02T12:00:00Z', max_weight: 90, total_volume: 900, sets_count: 2 },
    { date: '2026-01-01T12:00:00Z', max_weight: 100, total_volume: 1100, sets_count: 2 },
  ])
  expect(await f.get('history?limit=1')).toHaveLength(1)
})

test('another user\'s exercise and one that isn\'t there answer alike', async () => {
  const f = await fixture()
  const other = await f.s.user()
  const theirs = (await other.post('/exercises', { name: 'Theirs', muscle_group: 'chest' })).data.id
  for (const read of ['prs', 'history', 'summary', 'progress', 'workouts']) {
    for (const id of [theirs, 999999]) expect((await f.u.get(`/exercises/${id}/${read}`)).body.code).toBe('EXERCISE_NOT_FOUND')
    expect((await f.u.get(`/exercises/x/${read}`)).body.code).toBe('INVALID_EXERCISE_ID')
  }
})

test('no read goes through a whole table, or the sets of other users', async () => {
  const f = await fixture()
  f.workout('2026-01-01', [[[100, 5]]])
  const asked: [string, unknown[]][] = []
  const { all, get } = f.s.ctx.db
  f.s.ctx.db.all = (q, ...p) => (asked.push([q, p]), all(q, ...p)) as never
  f.s.ctx.db.get = (q, ...p) => (asked.push([q, p]), get(q, ...p)) as never
  for (const read of ['prs', 'history', 'summary', 'progress', 'workouts', 'usage?into=1']) await f.get(read)
  const about = asked.filter(([q]) => /workout_exercises|program_exercises/.test(q))
  expect(about.length).toBeGreaterThanOrEqual(6)
  for (const [q, p] of about) {
    const plan = all<{ detail: string }>(`EXPLAIN QUERY PLAN ${q}`, ...(p as number[])).map((r) => r.detail)
    expect(plan.filter((d) => /^SCAN (?!\(subquery)/.test(d)), q).toEqual([])
    // The workout, which says whose it is, comes before its sets.
    const order = ['SEARCH w ', 'SEARCH s '].map((t) => plan.findIndex((d) => d.startsWith(t)))
    if (order[1]! >= 0) expect(order[0]).toBeLessThan(order[1]!)
  }
})
