import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { server } from './server.ts'

type Server = ReturnType<typeof server>
type User = Awaited<ReturnType<Server['user']>>

const fixture = (name: string) => readFileSync(new URL(`./testdata/${name}`, import.meta.url))
const HEAD = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight (kg),Reps\n'
const BENCH = { new: { muscle_group: 'chest', category: 'strength', equipment: 'barbell' } }

function form(file?: string | Uint8Array, options?: unknown): FormData {
  const f = new FormData()
  if (file !== undefined) f.append('file', new Blob([file as string]), 'export.csv')
  if (options !== undefined) f.append('options', typeof options === 'string' ? options : JSON.stringify(options))
  return f
}
const preview = (u: User, file?: string | Uint8Array, options?: unknown) => u.post('/import/preview', form(file, options))
const send = (u: User, file?: string | Uint8Array, options?: unknown) => u.post('/import', form(file, options))
const both = async (u: User, file?: string | Uint8Array, options?: unknown) => [await preview(u, file, options), await send(u, file, options)]
const answer = (r: { status: number; body: any }) => [r.status, r.body.code]

const count = (s: Server, sql: string, ...p: (string | number)[]) => s.ctx.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${sql}`, ...p)!.n
const slug = (s: Server, name: string) => s.ctx.db.get<{ id: number }>('SELECT id FROM exercises WHERE slug = ?', name)!.id
const zone = (s: Server, u: User, name: string) => s.ctx.db.run('UPDATE user_settings SET timezone = ? WHERE user_id = ?', name, u.id)
const started = (s: Server, u: User) =>
  s.ctx.db.all<{ name: string; started_at: string; tz_offset_minutes: number }>('SELECT name, started_at, tz_offset_minutes FROM workouts WHERE user_id = ? ORDER BY id', u.id)
    .map((w) => [w.name, w.started_at, w.tz_offset_minutes])

test('a preview says what is in the file and where its exercises go', async () => {
  const s = server()
  const u = await s.user()
  const { status, data } = await preview(u, fixture('set_rows_comma.csv'))
  expect(status).toBe(200)
  expect(data).toMatchObject({
    format: 'set_rows', unit: '', needs_unit: true, needs_date_order: false, workouts: 2, sets: 7, first_date: '2026-03-01', last_date: '2026-03-03',
    already_imported: 0, months: [{ month: '2026-03', workouts: 2 }],
  })
  expect(data.exercises.map((e: any) => e.source_name)).toEqual(['Bench Press (Barbell)', 'Overhead Press (Barbell)', 'Rickshaw Zottman Thing', 'Running', 'Plank'])
  expect(data.exercises[0]).toMatchObject({ count: 3, workouts: 1, match: { how: 'alias', id: slug(s, 'barbell-bench-press') }, suggestions: [], new_guess: null })
  expect(data.exercises[2]).toMatchObject({ match: null, suggestions: expect.any(Array), new_guess: { muscle_group: expect.any(String) } })
  expect(count(s, 'workouts')).toBe(0)
})

test('the months without a workout are listed too, but not those of a span too long to draw', async () => {
  const u = await server().user()
  const row = (day: string) => `${day} 18:00:00,W${day},1h,Squat,1,100,5\n`
  expect((await preview(u, HEAD + row('2025-11-30') + row('2025-11-12') + row('2026-02-02'))).data.months).toEqual([
    { month: '2025-11', workouts: 2 }, { month: '2025-12', workouts: 0 }, { month: '2026-01', workouts: 0 }, { month: '2026-02', workouts: 1 },
  ])
  expect((await preview(u, HEAD + row('2006-04-30') + row('2026-03-01'))).data.months).toHaveLength(240)
  expect((await preview(u, HEAD + row('2006-03-31') + row('2026-03-01'))).data.months).toEqual([])
})

test('an import is refused whole until unit, order and every exercise are known', async () => {
  const s = server()
  const u = await s.user(), other = await s.user()
  const file = fixture('set_rows_comma.csv')
  expect(answer(await send(u, file, { mapping: {} }))).toEqual([400, 'IMPORT_UNIT_REQUIRED'])
  expect(answer(await send(u, file, { unit: 'stone' }))).toEqual([400, 'IMPORT_OPTIONS_INVALID'])
  const unmapped = await send(u, file, { unit: 'kg' })
  expect([unmapped.status, unmapped.body.code, unmapped.body.params]).toEqual([400, 'IMPORT_EXERCISES_UNMAPPED', { count: 1, example: 'Rickshaw Zottman Thing' }])

  const theirs = (await other.post('/exercises', { name: 'Theirs', muscle_group: 'chest', category: 'strength', equipment: 'barbell' })).data.id
  expect(theirs).toBeGreaterThan(0)
  const to = (target: unknown) => send(u, file, { unit: 'kg', mapping: { 'Rickshaw Zottman Thing': target } })
  for (const id of [theirs, 999_999]) expect(answer(await to(id))).toEqual([400, 'UNKNOWN_EXERCISES'])
  for (const bad of [0, 1.5, '7', {}, null, { new: [] }, { new: { muscle_group: 1 } }]) expect(answer(await to(bad))).toEqual([400, 'IMPORT_OPTIONS_INVALID'])
  expect(answer(await to({ new: { ...BENCH.new, muscle_group: 'wings' } }))).toEqual([422, 'INVALID_TAXONOMY'])
  expect([count(s, 'workouts'), count(s, 'exercises WHERE owner_user_id = ?', u.id)]).toEqual([0, 0])
})

test('a file is stored once, in lb, with the clock of the account', async () => {
  const s = server()
  const u = await s.user(), other = await s.user()
  zone(s, u, 'America/New_York')
  const file = fixture('set_rows_comma.csv')
  const options = { unit: 'kg', mapping: {
    'Overhead Press (Barbell)': slug(s, 'plank'),
    'Rickshaw Zottman Thing': { new: { muscle_group: 'biceps', category: 'strength', equipment: 'dumbbell' } },
    Running: { new: { muscle_group: 'quadriceps', category: 'cardio', equipment: 'other' } },
  } }
  expect((await send(u, file, options)).data).toMatchObject({ imported: 2, skipped_duplicates: 0, created_exercises: 2 })

  const [first] = (await u.get('/workouts')).data.toReversed()
  const workout = (await u.get(`/workouts/${first.id}`)).data
  // 18:30 in New York on 1 March, before the clocks change.
  expect(workout).toMatchObject({ name: 'Push Day', started_at: '2026-03-01T23:30:00Z', tz_offset_minutes: -300, duration: 3900 })
  expect(workout.exercises[0]).toMatchObject({ notes: 'Felt good', exercise_id: slug(s, 'barbell-bench-press') })
  expect(workout.exercises[0].sets[1]).toMatchObject({ set_number: 2, weight: 137.7888, rpe: 8.5 })
  expect(workout.exercises[1].exercise_id).toBe(slug(s, 'plank'))
  expect(s.ctx.db.get("SELECT s.distance, s.duration, s.reps FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id JOIN exercises e ON e.id = we.exercise_id WHERE e.name = 'Running' AND e.owner_user_id = ?", u.id))
    .toEqual({ distance: 5000, duration: 1500, reps: 0 })
  expect(count(s, 'workouts WHERE import_key IS NOT NULL AND client_id IS NULL')).toBe(2)

  expect((await preview(u, file)).data.already_imported).toBe(2)
  expect((await send(u, file, options)).data).toMatchObject({ imported: 0, skipped_duplicates: 2, created_exercises: 0 })
  // Another account holds none of it.
  expect((await send(other, file, options)).data).toMatchObject({ imported: 2, created_exercises: 2 })
  expect([count(s, 'workouts WHERE user_id = ?', u.id), count(s, 'sets')]).toEqual([2, 14])
})

test('two imports of one file at once store it once', async () => {
  const s = server()
  const u = await s.user()
  const file = HEAD + Array.from({ length: 40 }, (_, i) => `2026-03-${String((i % 28) + 1).padStart(2, '0')} 10:${i + 10}:00,W${i},,Plank,1,0,1\n`.repeat(100)).join('')
  const done = await Promise.all([send(u, file), send(u, file)])
  expect(done.reduce((n, r) => n + r.data.imported, 0)).toBe(40)
  expect(done.every((r) => r.data.imported + r.data.skipped_duplicates === 40)).toBe(true)
  expect([count(s, 'workouts'), count(s, 'sets')]).toEqual([40, 4000])
})

test('a workout has the offset its zone had then', async () => {
  const s = server()
  const u = await s.user()
  const file = fixture('set_rows_unit_header.csv')
  expect((await send(u, file, { timezone: 'America/New_York' })).data.imported).toBe(3)
  const at = started(s, u)
  expect(at).toContainEqual(['Saturday', '2026-03-07 17:00:00', -300])
  expect(at).toContainEqual(['Sunday', '2026-03-08 16:00:00', -240])
  // 02:30 on the night the clocks jump does not exist. It still lands on that day.
  const [, night, offset] = at.find(([name]) => name === 'Night owl') as [string, string, number]
  expect(new Date(Date.parse(`${night.replace(' ', 'T')}Z`) + offset * 60_000).toISOString().slice(0, 10)).toBe('2026-03-08')
  for (const r of await both(u, file, { timezone: 'Mars/Olympus' })) expect([...answer(r), r.body.params]).toEqual([400, 'UNKNOWN_TIMEZONE', { timezone: 'Mars/Olympus' }])
})

test('semicolons and decimal commas, and a file with a BOM, CRLF and tabs', async () => {
  const s = server()
  const u = await s.user()
  const done = await send(u, fixture('set_rows_semicolon.csv'), { mapping: { 'Leg Press': slug(s, 'leg-press') } })
  expect(done.data).toMatchObject({ imported: 1, warnings: [{ code: 'set_type_flattened' }] })
  expect([count(s, 'sets WHERE is_warmup = 1'), count(s, 'sets')]).toEqual([1, 5])
  expect(s.ctx.db.get('SELECT weight FROM sets WHERE rpe = 7.5')).toEqual({ weight: 137.7888 })

  const tabs = `\uFEFF${HEAD.trim().replaceAll(',', '\t')}\r\n31.12.2025 18:30\tSilvester\t\tPlank\t1\t62,5\t5\r\n`
  expect((await send(u, tabs)).data).toMatchObject({ imported: 1 })
  expect(started(s, u).at(-1)!.slice(0, 2)).toEqual(['Silvester', '2025-12-31 18:30:00'])
  expect(s.ctx.db.get('SELECT weight FROM sets ORDER BY id DESC LIMIT 1')).toEqual({ weight: 137.7888 })
})

test('a new exercise takes the one the user already has of that name', async () => {
  const s = server()
  const u = await s.user()
  const mine = (await u.post('/exercises', { name: 'zottman thing', muscle_group: 'biceps', category: 'strength', equipment: 'dumbbell' })).data.id
  const options = { mapping: { 'Zottman Thing': BENCH } }
  // Mapped by hand: a name that matches on its own would not show it.
  expect((await send(u, `${HEAD}2026-03-01 10:00:00,W,,Zottman Thing,1,10,5\n`, options)).data).toMatchObject({ imported: 1, created_exercises: 0 })
  expect(s.ctx.db.all('SELECT exercise_id FROM workout_exercises')).toEqual([{ exercise_id: mine }])
})

test('an exercise merged since goes to the one it was merged into', async () => {
  const s = server()
  const u = await s.user()
  const old = s.exercise('Old Curl'), kept = s.exercise('Kept Curl')
  s.ctx.db.run('UPDATE exercises SET merged_into_id = ?, archived_at = ? WHERE id = ?', kept, '2026-01-01 00:00:00', old)
  expect((await send(u, `${HEAD}2026-03-01 10:00:00,W,,Some Curl,1,10,5\n`, { mapping: { 'Some Curl': old } })).status).toBe(200)
  expect(s.ctx.db.all('SELECT exercise_id FROM workout_exercises')).toEqual([{ exercise_id: kept }])
})

test.each([['typed_set_rows_kg.csv', 132.2772, 5000, 'lb'], ['typed_set_rows_lbs.csv', 60, 8046.72, 'kg']])(
  'the other layout, %s: the unit of its header wins over the one sent', async (name, weight, distance, unit) => {
    const s = server()
    const u = await s.user()
    const names = ['Bench Press (Barbell)', 'Bicep Curl (Dumbbell)', 'Triceps Pushdown (Cable)', 'Lat Pulldown (Cable)', 'Seated Cable Row', 'Face Pull', 'Running']
    expect((await send(u, fixture(name), { unit, mapping: Object.fromEntries(names.map((n) => [n, BENCH])) })).data.imported).toBe(2)
    const first = s.ctx.db.get('SELECT w.notes, we.notes AS exercise, s.weight FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id JOIN workouts w ON w.id = we.workout_id WHERE s.set_number = 2 AND we.order_index = 0 AND w.name = ?', 'Upper A')
    expect(first).toEqual({ notes: 'Good session', exercise: 'Pause reps', weight })
    expect(s.ctx.db.get('SELECT distance FROM sets WHERE distance > 0')).toEqual({ distance })
    expect([count(s, 'workout_exercises WHERE superset_group = 1'), count(s, 'workout_exercises WHERE superset_group IS NOT NULL')]).toEqual([2, 2])
    expect([count(s, 'sets WHERE is_warmup = 1'), count(s, 'sets')]).toEqual([1, 10])
  })

test("Liftjack's own export comes back as it was", async () => {
  const s = server()
  const u = await s.user()
  const mine = (await u.post('/exercises', { name: 'Bench Press', ...BENCH.new })).data.id
  const file = fixture('lyftr_export.csv')
  const { data } = await preview(u, file)
  expect(data).toMatchObject({ format: 'set_rows', unit: 'kg', needs_unit: false })
  expect(data.exercises[0].match).toMatchObject({ how: 'custom', id: mine })
  expect((await send(u, file)).data.imported).toBe(2)
  expect(s.ctx.db.get('SELECT s.* FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.exercise_id = ? AND s.set_number = 2', mine))
    .toMatchObject({ reps: 5, duration: 30, distance: 100, rpe: 8.5, weight: 100.0016, is_warmup: 0 })
  expect(count(s, 'sets WHERE is_warmup = 1')).toBe(1)
})

test('a workout logged in the app is not imported again from its export', async () => {
  const s = server()
  const u = await s.user()
  zone(s, u, 'Asia/Tokyo')
  // It happened in New York, which is not the zone of the account.
  const logged = await u.post('/workouts', {
    name: 'Push A', started_at: '2026-03-01T23:30:00.456Z', tz_offset_minutes: -300, exercises: [{ exercise_id: slug(s, 'plank'), sets: [{ reps: 1 }] }],
  })
  expect(logged.status).toBe(201)
  const file = `${HEAD}2026-03-01 18:30:00,Push A,0m,Plank,1,0,1\n`
  expect((await preview(u, file)).data.already_imported).toBe(1)
  expect((await send(u, file)).data).toMatchObject({ imported: 0, skipped_duplicates: 1 })
  expect((await send(u, file.replace('Push A', 'Push B'))).data.imported).toBe(1)
})

test('a workout of more than 500 sets is left out with a warning', async () => {
  const s = server()
  const u = await s.user()
  const sets = (name: string, n: number, day: number) => `2026-03-0${day} 10:00:00,${name},,Plank,1,0,1\n`.repeat(n)
  const { data } = await send(u, HEAD + sets('Huge', 501, 1) + sets('Fine', 500, 2))
  expect(data).toMatchObject({ imported: 1, skipped_duplicates: 0, warnings: [{ code: 'workout_too_large', count: 1, detail: 'Huge 2026-03-01' }] })
  expect(count(s, 'sets')).toBe(500)
})

test.each(['/', '.'])('the order of days and months written with %s', async (sep) => {
  const s = server()
  const u = await s.user()
  const row = (date: string, name = 'W') => `${date.replaceAll('/', sep)} 10:00:00,${name},,Plank,1,0,1\n`
  const unsure = HEAD + row('03/04/2026')
  expect((await preview(u, unsure)).data.needs_date_order).toBe(true)
  expect(answer(await send(u, unsure))).toEqual([400, 'IMPORT_DATE_ORDER_REQUIRED'])
  expect(answer(await send(u, unsure, { date_order: 'ymd' }))).toEqual([400, 'IMPORT_OPTIONS_INVALID'])
  expect((await send(u, unsure, { date_order: 'dmy' })).data.imported).toBe(1)
  // One day over 12 settles the whole file, whatever order was sent.
  const settled = HEAD + row('05/04/2026', 'A') + row('13/04/2026', 'B')
  expect((await preview(u, settled)).data).toMatchObject({ needs_date_order: false, first_date: '2026-04-05' })
  expect((await send(u, settled, { date_order: 'mdy' })).data.imported).toBe(2)
  expect(started(s, u).map((w) => w[1])).toEqual(['2026-04-03 10:00:00', '2026-04-05 10:00:00', '2026-04-13 10:00:00'])
  for (const r of await both(u, HEAD + row('13/04/2026') + row('04/13/2026'))) expect(answer(r)).toEqual([422, 'IMPORT_DATE_ORDER_CONFLICT'])
})

test('a date no workout can have is skipped with a warning', async () => {
  const u = await server().user()
  const row = (day: string, name: string) => `${day} 10:00:00,${name},,Plank,1,0,1\n`
  const [seen, done] = await both(u, HEAD + row('1900-01-01', 'Old') + row('2099-01-01', 'Future') + row('2026-03-02', 'Fine'))
  const warnings = [{ code: 'workout_date_out_of_range', count: 2, detail: '1900-01-01 10:00:00' }]
  expect(seen!.data).toMatchObject({ workouts: 1, warnings })
  expect(done!.data).toMatchObject({ imported: 1, warnings })
})

test('what is no workout file is refused by both routes', async () => {
  const u = await server().user()
  const good = fixture('set_rows_unit_header.csv')
  const cases: [string | Uint8Array | undefined, unknown, number, string][] = [
    [undefined, undefined, 400, 'IMPORT_FILE_MISSING'],
    ['a,b\n1,2\n', undefined, 422, 'IMPORT_FORMAT_UNKNOWN'],
    [HEAD, undefined, 422, 'IMPORT_FILE_EMPTY'],
    [good, '{nope', 400, 'IMPORT_OPTIONS_INVALID'],
    [good, '[1]', 400, 'IMPORT_OPTIONS_INVALID'],
    [HEAD + ','.repeat(1 << 20), undefined, 422, 'IMPORT_FILE_TOO_COMPLEX'],
  ]
  for (const [file, options, status, code] of cases) for (const r of await both(u, file, options)) expect(answer(r)).toEqual([status, code])
  for (const path of ['/import', '/import/preview']) {
    expect(answer(await u.post(path, {}))).toEqual([400, 'IMPORT_FILE_MISSING'])
    expect(answer(await u.post(path, 'a=b', { 'Content-Type': 'application/x-www-form-urlencoded' }))).toEqual([400, 'IMPORT_FILE_MISSING'])
  }
})

test('2,000 workouts of 20 sets go in with few statements, each row under its own workout', async () => {
  const s = server()
  const u = await s.user()
  const names = ['Bench Press (Barbell)', 'Squat (Barbell)', 'Plank', 'Pull Up', 'Deadlift (Barbell)']
  let file = HEAD
  for (let w = 0; w < 2000; w++) {
    const at = new Date(Date.UTC(2020, 0, 1, 18) + w * 86_400_000).toISOString().slice(0, 19).replace('T', ' ')
    for (let i = 0; i < 20; i++) file += `${at},Workout ${w},1h 5m,${names[i >> 2]},${(i % 4) + 1},${w + 1},${i + 1}\n`
  }
  let statements = 0
  for (const name of ['all', 'get', 'run'] as const) {
    const real = s.ctx.db[name] as (...a: any[]) => any
    s.ctx.db[name] = ((...a: any[]) => (statements++, real(...a))) as never
  }
  const from = performance.now()
  const { data } = await send(u, file, { unit: 'lb' })
  const ms = Math.round(performance.now() - from), used = statements
  expect(data).toMatchObject({ imported: 2000, skipped_duplicates: 0, created_exercises: 0, warnings: [] })
  // A query per workout would be 2,000 and more.
  expect(used).toBeLessThan(200)

  const rows = { workouts: count(s, 'workouts'), workout_exercises: count(s, 'workout_exercises'), sets: count(s, 'sets') }
  expect(rows).toEqual({ workouts: 2000, workout_exercises: 10_000, sets: 40_000 })
  // A file in kg, so a weight says which workout its row came from.
  expect(count(s, `sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id JOIN workouts w ON w.id = we.workout_id
    WHERE w.name <> 'Workout ' || CAST(round(s.weight / 2.20462) - 1 AS INTEGER) OR s.reps <> we.order_index * 4 + s.set_number`)).toBe(0)
  // A Durable Object counts a write for each index a row goes in.
  let writes = 0
  for (const [table, n] of Object.entries(rows)) {
    const indexes = s.ctx.db.all<{ name: string; partial: number }>(`PRAGMA index_list(${table})`)
    writes += n * (1 + indexes.length)
  }
  console.log(`${Math.round(file.length / 1024)} KB, ${ms} ms, ${used} statements, ${writes} row writes at most`)
  const again = await send(u, file, { unit: 'lb' })
  expect(again.data).toMatchObject({ imported: 0, skipped_duplicates: 2000 })
}, 30_000)
