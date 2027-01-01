import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { carrySupersets, normaliseSupersets, supersetsContiguous } from '../src/stores/supersets.ts'
import { createWorkout } from '../src/stores/workouts.ts'
import { server } from './server.ts'

const CLIENT_ID = '0b9f2a52-6f0e-4a53-9a39-0d8c9f3a5b11'
const groupsOf = (workout: any) => workout.exercises.map((e: any) => e.superset_group)

async function setup(options?: Parameters<typeof server>[0]) {
  const s = server(options)
  return { s, u: await s.user(), bench: s.exercise('Bench'), row: s.exercise('Row', { muscle_group: 'back' }), squat: s.exercise('Squat') }
}

test('a saved workout reads back whole, without the fields that are zero', async () => {
  const { s, u, bench } = await setup()
  const plank = s.exercise('Side plank', { tracking_type: 'time' })
  const saved = await u.post('/workouts', {
    name: 'Push', notes: 'good', duration: 3600, started_at: '2026-12-15T20:00:00.750-05:00', tz_offset_minutes: -300,
    exercises: [
      { exercise_id: bench, notes: 'slow', rest_seconds: 120, sets: [{ set_number: 9, reps: 10, weight: 45, is_warmup: true }, { reps: 5, weight: 102.5, rpe: 8.5 }] },
      { exercise_id: plank, sets: [{ duration: 60, distance: 1.5 }] },
      { exercise_id: bench },
    ],
  })
  expect(saved.status).toBe(201)
  const exercise = (id: number, name: string, tracking_type: string) => ({
    id, slug: `test-${name.toLowerCase().replace(' ', '-')}`, name, muscle_group: 'chest', secondary_muscles: [], category: 'strength', equipment: 'barbell', description: '', is_custom: false, archived: false, tracking_type,
  })
  const [first, second, third] = saved.data.exercises
  expect(saved.data).toEqual({
    id: saved.data.id, user_id: u.id, name: 'Push', notes: 'good', duration: 3600,
    started_at: '2026-12-16T01:00:00Z', tz_offset_minutes: -300, created_at: '2026-12-16T12:00:00Z',
    exercises: [
      { id: first.id, workout_id: saved.data.id, exercise_id: bench, order_index: 0, notes: 'slow', rest_seconds: 120, superset_group: null, exercise: exercise(bench, 'Bench', 'weight_reps'),
        sets: [
          { id: first.sets[0].id, workout_exercise_id: first.id, set_number: 1, reps: 10, weight: 45, is_warmup: true },
          { id: first.sets[1].id, workout_exercise_id: first.id, set_number: 2, reps: 5, weight: 102.5, rpe: 8.5, is_warmup: false },
        ] },
      { id: second.id, workout_id: saved.data.id, exercise_id: plank, order_index: 1, rest_seconds: 0, superset_group: null, exercise: exercise(plank, 'Side plank', 'time'),
        sets: [{ id: second.sets[0].id, workout_exercise_id: second.id, set_number: 1, duration: 60, distance: 1.5, is_warmup: false }] },
      { id: third.id, workout_id: saved.data.id, exercise_id: bench, order_index: 2, rest_seconds: 0, superset_group: null, exercise: exercise(bench, 'Bench', 'weight_reps') },
    ],
  })
  expect((await u.get(`/workouts/${saved.data.id}`)).data).toEqual(saved.data)
  expect((await u.get('/workouts')).data).toEqual([saved.data])
})

test('a list is paged and searched, newest first, with as many queries for one workout as for many', async () => {
  const { s, u, bench } = await setup()
  expect((await u.get('/workouts')).data).toEqual([])
  for (let i = 1; i <= 25; i++) {
    createWorkout(s.ctx, u.id, { name: i % 5 ? `Push ${i}` : `LEGS 50% ${i}`, started_at: `2026-11-${String(i).padStart(2, '0')}T10:00:00Z`, exercises: [{ exercise_id: bench, sets: [{ reps: i }] }] })
  }
  const names = async (query: string) => (await u.get(`/workouts${query}`)).data.map((w: any) => w.name)
  expect(await names('?limit=2&offset=1')).toEqual(['Push 24', 'Push 23'])
  // Out of range falls back to 20.
  for (const q of ['', '?limit=101', '?limit=0', '?limit=x&offset=-1']) expect(await names(q)).toHaveLength(20)
  expect(await names('?q=legs&limit=3')).toEqual(['LEGS 50% 25', 'LEGS 50% 20', 'LEGS 50% 15'])
  expect(await names('?q=50%25%2025')).toEqual(['LEGS 50% 25'])
  // A % is a character here, not "anything".
  expect(await names('?q=push%25')).toEqual([])

  const { all } = s.ctx.db
  const count = async (query: string) => {
    let n = 0
    s.ctx.db.all = ((...args: Parameters<typeof all>) => (n++, all(...args))) as typeof all
    const { data } = await u.get(`/workouts${query}`)
    s.ctx.db.all = all
    expect(data.at(-1).exercises[0].sets).toHaveLength(1)
    return n
  }
  expect(await count('?limit=25')).toBe(await count('?limit=1'))
})

test('exercises are shown in the reader language, with their own tracking type', async () => {
  const { s, u, bench } = await setup()
  s.ctx.db.run("INSERT INTO exercise_translations (exercise_id, locale, name) VALUES (?, 'es', 'Press de banca')", bench)
  s.ctx.db.run("INSERT INTO exercise_tracking_overrides (user_id, exercise_id, tracking_type) VALUES (?, ?, 'reps')", u.id, bench)
  const other = await s.user()
  const body = { name: 'A', exercises: [{ exercise_id: bench }] }
  const mine = (await u.post('/workouts?locale=es-MX', body)).data.exercises[0].exercise
  expect(mine).toMatchObject({ name: 'Press de banca', tracking_type: 'reps', tracking_type_overridden: true })
  const theirs = (await other.post('/workouts', body)).data.exercises[0].exercise
  expect(theirs).toMatchObject({ name: 'Bench', tracking_type: 'weight_reps' })
  expect(theirs).not.toHaveProperty('tracking_type_overridden')
})

test('without a start it is now, and without an offset the zone of the account at that instant', async () => {
  const { s, u } = await setup()
  s.ctx.db.run("UPDATE user_settings SET timezone = 'America/New_York' WHERE user_id = ?", u.id)
  for (const started_at of [undefined, null, '0001-01-01T00:00:00Z']) {
    expect((await u.post('/workouts', { name: 'A', started_at })).data).toMatchObject({ started_at: '2026-12-16T12:00:00Z', tz_offset_minutes: -300 })
  }
  expect((await u.post('/workouts', { name: 'A', started_at: '2026-07-01T12:00:00Z' })).data.tz_offset_minutes).toBe(-240)
  expect((await u.post('/workouts', { name: 'A', tz_offset_minutes: 0 })).data.tz_offset_minutes).toBe(0)
})

test('a body that breaks a rule is refused with its code', async () => {
  const { s, u, bench, row } = await setup()
  const other = await s.user()
  const theirs = s.ctx.db.run("INSERT INTO exercises (name, owner_user_id) VALUES ('Theirs', ?)", other.id).id
  const broken = async (body: object) => {
    const { status, body: b } = await u.post('/workouts', { name: 'A', ...body })
    return [status, b.params?.violations ?? b.code]
  }
  expect(await broken({ name: '' })).toEqual([422, [{ code: 'REQUIRED', params: { field: 'name' } }]])
  expect(await broken({ exercises: [{ sets: [{ duration: 86_401, distance: -1, rpe: 11 }] }] })).toEqual([422, [
    { code: 'REQUIRED', params: { field: 'exercise_id' } }, { code: 'ABOVE_MAXIMUM', params: { field: 'duration', max: 86_400 } },
    { code: 'BELOW_MINIMUM', params: { field: 'distance', min: 0 } }, { code: 'ABOVE_MAXIMUM', params: { field: 'rpe', max: 10 } },
  ]])
  expect(await broken({ exercises: [{ exercise_id: bench, superset_group: 0 }] })).toEqual([422, [{ code: 'BELOW_MINIMUM', params: { field: 'superset_group', min: 1 } }]])
  const sets = (n: number) => Array.from({ length: n }, () => ({ reps: 1 }))
  expect(await broken({ exercises: [{ exercise_id: bench, sets: sets(250) }, { exercise_id: row, sets: sets(251) }] }))
    .toEqual([422, [{ code: 'TOO_MANY_WORKOUT_SETS', params: { max: 500 } }]])
  expect(await broken({ exercises: [1, null, 1].map((superset_group) => ({ exercise_id: bench, superset_group })) })).toEqual([422, [{ code: 'SUPERSET_NOT_CONTIGUOUS' }]])
  expect(await broken({ started_at: 'yesterday' })).toEqual([400, 'BODY_UNREADABLE'])
  expect(await broken({ client_id: CLIENT_ID.toUpperCase() })).toEqual([422, 'INVALID_CLIENT_ID'])
  for (const exercise_id of [theirs, 987_654]) expect(await broken({ exercises: [{ exercise_id: bench }, { exercise_id }] })).toEqual([400, 'UNKNOWN_EXERCISES'])
  expect((await u.get('/workouts')).data).toEqual([])
  expect((await u.get('/workouts/x')).body.code).toBe('INVALID_WORKOUT_ID')
})

test('the most sets a workout may have are all stored, in order', async () => {
  const { u, bench, row } = await setup()
  const sets = Array.from({ length: 250 }, (_, i) => ({ reps: i + 1, weight: i / 2 }))
  const { status, data } = await u.post('/workouts', { name: 'Long', exercises: [{ exercise_id: bench, sets }, { exercise_id: row, sets }] })
  expect(status).toBe(201)
  for (const e of data.exercises) expect(e.sets.map((s: any) => [s.set_number, s.reps, s.weight ?? 0])).toEqual(sets.map((s, i) => [i + 1, s.reps, s.weight]))
})

test('a repeat of a save answers the first one, even after its exercise went', async () => {
  const { s, u } = await setup()
  const own = s.ctx.db.run("INSERT INTO exercises (name, owner_user_id) VALUES ('Mine', ?)", u.id).id
  const body = { name: 'A', client_id: CLIENT_ID, exercises: [{ exercise_id: own, sets: [{ reps: 5 }] }] }
  const first = await u.post('/workouts', body)
  const again = await u.post('/workouts', { ...body, name: 'B' })
  expect([first.status, again.status]).toEqual([201, 200])
  expect(again.data).toEqual(first.data)
  expect((await u.post('/workouts', { ...body, exercises: [{ exercise_id: 987_654 }] })).data.id).toBe(first.data.id)
  // The id is the user's own, and saves without one are never the same workout.
  const other = await s.user()
  expect((await other.post('/workouts', { name: 'C', client_id: CLIENT_ID })).status).toBe(201)
  for (let i = 0; i < 2; i++) expect((await u.post('/workouts', { name: 'D' })).status).toBe(201)
  expect((await u.get('/workouts')).data).toHaveLength(3)
})

test('a late repeat of a deleted workout does not bring it back', async () => {
  const { s, u } = await setup()
  const other = await s.user()
  const { id } = (await u.post('/workouts', { name: 'A', client_id: CLIENT_ID })).data
  expect((await other.delete(`/workouts/${id}`)).body.code).toBe('WORKOUT_NOT_FOUND')
  expect((await u.delete(`/workouts/${id}`)).data).toEqual({ deleted: true })
  expect((await u.delete(`/workouts/${id}`)).status).toBe(404)
  const retry = await u.post('/workouts', { name: 'A', client_id: CLIENT_ID })
  expect([retry.status, retry.body.code]).toEqual([410, 'WORKOUT_DELETED'])
  expect((await other.post('/workouts', { name: 'A', client_id: CLIENT_ID })).status).toBe(201)
})

test('an exercise merged since is saved as the one it went into', async () => {
  const { s, u, bench } = await setup()
  const own = (name: string, into: number) => s.ctx.db.run('INSERT INTO exercises (name, owner_user_id, merged_into_id) VALUES (?, ?, ?)', name, u.id, into).id
  const second = own('Second', bench)
  const first = own('First', second)
  const { data } = await u.post('/workouts', { name: 'A', exercises: [{ exercise_id: first }, { exercise_id: bench }] })
  expect(data.exercises.map((e: any) => e.exercise_id)).toEqual([bench, bench])
})

test('an edit replaces the exercises, and moves the instant and its offset only together', async () => {
  const { s, u, bench, row } = await setup()
  const { data: w } = await u.post('/workouts', { name: 'A', started_at: '2026-12-10T20:00:00Z', tz_offset_minutes: 840, exercises: [{ exercise_id: bench, sets: [{ reps: 5 }] }] })
  const renamed = await u.put(`/workouts/${w.id}`, { name: 'B', tz_offset_minutes: -660, exercises: [{ exercise_id: row, sets: [{ reps: 8 }] }] })
  expect(renamed.data).toMatchObject({ name: 'B', started_at: '2026-12-10T20:00:00Z', tz_offset_minutes: 840, exercises: [{ exercise_id: row, sets: [{ reps: 8 }] }] })
  expect(renamed.data.exercises).toHaveLength(1)
  expect(s.ctx.db.get('SELECT COUNT(*) AS n FROM sets')).toEqual({ n: 1 })
  const moved = await u.put(`/workouts/${w.id}`, { name: 'B', started_at: '2026-12-11T23:00:00Z', tz_offset_minutes: -660 })
  expect(moved.data).toMatchObject({ started_at: '2026-12-11T23:00:00Z', tz_offset_minutes: -660 })
  expect(moved.data).not.toHaveProperty('exercises')
  s.ctx.db.run("UPDATE user_settings SET timezone = 'Asia/Tokyo' WHERE user_id = ?", u.id)
  expect((await u.put(`/workouts/${w.id}`, { name: 'B', started_at: '2026-12-11T23:00:00Z' })).data.tz_offset_minutes).toBe(540)
})

test('another user can neither read nor change a workout', async () => {
  const { s, u, bench } = await setup()
  const other = await s.user()
  const { data } = await u.post('/workouts', { name: 'A', exercises: [{ exercise_id: bench }] })
  const path = `/workouts/${data.id}`
  for (const answer of [await other.get(path), await other.put(path, { name: 'Mine' }), await other.delete(path)]) {
    expect([answer.status, answer.body.code]).toEqual([404, 'WORKOUT_NOT_FOUND'])
  }
  expect((await other.get('/workouts')).data).toEqual([])
  expect((await u.get(path)).data).toEqual(data)
})

test('superset labels follow the rules the app has', () => {
  const { cases } = JSON.parse(readFileSync(new URL('../../../packages/shared/src/utils/supersets.fixtures.json', import.meta.url), 'utf8'))
  expect(cases.length).toBeGreaterThan(5)
  for (const c of cases) {
    expect(supersetsContiguous(c.input), c.name).toBe(c.contiguous)
    if (c.contiguous) expect(normaliseSupersets(c.input), c.name).toEqual(c.normalised)
  }
})

test.each([
  ['unchanged rows keep their labels', [1, 2, 3], [1, 1, null], [1, 2, 3], [1, 1, null]],
  ['a pair reordered stays a pair', [1, 2, 3], [1, 1, null], [2, 1, 3], [1, 1, null]],
  ['an added row takes none', [1, 2], [1, 1], [1, 2, 9], [1, 1, null]],
  ['repeats match by occurrence', [5, 5, 6, 5], [1, 1, null, null], [5, 5, 6, 5], [1, 1, null, null]],
  ['a row put inside a group drops all', [1, 2], [1, 1], [1, 9, 2], [null, null, null]],
  ['nothing held', [], [], [1, 2], [null, null]],
])('carried supersets: %s', (_, before, groups, ids, want) => {
  expect(carrySupersets(before.map((exercise_id, i) => ({ exercise_id, superset_group: groups[i] })), ids)).toEqual(want)
})

test('an edit links and unlinks supersets, and one from an old client keeps them', async () => {
  const { u, bench, row, squat } = await setup()
  const rows = (...groups: (number | null)[]) => [bench, row, squat].map((exercise_id, i) => ({ exercise_id, superset_group: groups[i] }))
  const { data: w } = await u.post('/workouts', { name: 'A', exercises: rows(7, 7, null) })
  expect(groupsOf(w)).toEqual([1, 1, null])
  const edit = async (exercises: object[]) => groupsOf((await u.put(`/workouts/${w.id}`, { name: 'A', exercises })).data)
  const old = (...ids: number[]) => ids.map((exercise_id) => ({ exercise_id }))
  expect(await edit(old(row, bench, squat))).toEqual([1, 1, null])
  expect(await edit(old(row, squat, bench))).toEqual([null, null, null])
  expect(await edit(rows(null, 3, 3))).toEqual([null, 1, 1])
  // One explicit null is a client that knows them.
  expect(await edit([{ exercise_id: bench }, { exercise_id: row }, { exercise_id: squat, superset_group: null }])).toEqual([null, null, null])
  expect(groupsOf((await u.post('/workouts', { name: 'B', exercises: old(bench, row) })).data)).toEqual([null, null])
})
