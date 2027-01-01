import { expect, test } from 'vitest'
import { records } from '../src/importer/csv.ts'
import { csvText, EXPORTED, snapshot } from '../src/stores/export.ts'
import { createWorkout } from '../src/stores/workouts.ts'
import { server } from './server.ts'

/** An account with a row in every table, each text ending in `tag`. */
async function account(s: ReturnType<typeof server>, tag: string, unit = 'lbs', offset = -300) {
  const u = await s.user(`${tag}@example.com`)
  const run = (sql: string, ...p: (string | number | null)[]) => s.ctx.db.run(sql, ...p).id
  run("UPDATE user_settings SET weight_unit = ?, timezone = 'America/New_York', display_name = ? WHERE user_id = ?", unit, tag, u.id)
  const catalog = run('INSERT INTO exercises (name, slug) VALUES (?, ?)', `Catalog ${tag}`, `slug-${tag}`)
  const custom = run(
    `INSERT INTO exercises (name, owner_user_id, custom_uuid, secondary_muscles, instructions, created_at)
     VALUES (?, ?, ?, '["biceps"]', '["step one"]', '2026-01-02 03:04:05')`, `Custom ${tag}`, u.id, `uuid-${tag}`)
  run("INSERT INTO exercise_tracking_overrides (user_id, exercise_id, tracking_type) VALUES (?, ?, 'reps')", u.id, catalog)
  const program = (await u.post('/programs', { name: `Program ${tag}`, notes: 'pn', days: [{ name: 'Day A', exercises: [{ exercise_id: catalog, sets: [{ target_reps: 5, target_weight: 135, target_duration: 90, target_distance: 1500.5 }] }] }] })).data
  run('UPDATE program_sets SET suggested_weight = 140, suggested_reps = 5 WHERE id = ?', program.days[0].exercises[0].sets[0].id)
  await u.post('/workouts', {
    name: `Push ${tag}`, notes: `felt "good", ${tag}`, duration: 3900, started_at: '2026-03-01T02:30:00Z', tz_offset_minutes: offset, program_id: program.id, program_day_id: program.days[0].id,
    exercises: [
      { exercise_id: catalog, notes: `note ${tag}`, rest_seconds: 120, superset_group: 1, sets: [{ reps: 10, weight: 45, is_warmup: true }, { reps: 5, weight: 220.462262185, duration: 30, distance: 100, rpe: 8.5 }] },
      { exercise_id: custom, superset_group: 1, sets: [{ reps: 8, weight: 100 }] },
    ],
  })
  run("INSERT INTO weight_logs (user_id, weight, notes, logged_on) VALUES (?, 180.5, ?, '2026-03-01')", u.id, tag)
  run("INSERT INTO food_logs (user_id, name, calories, logged_on, logged_at) VALUES (?, ?, 250, '2026-03-01', '2026-03-01 08:00:00')", u.id, tag)
  run('INSERT INTO saved_foods (user_id, name) VALUES (?, ?)', u.id, tag)
  run("INSERT INTO active_sessions (user_id, data) VALUES (?, 'SESSION-MARKER')", u.id)
  return { ...u, catalog, custom, program }
}
const csv = (text: string) => [...records(text, ',')]

test('the JSON export has everything the account holds', async () => {
  const s = server({ now: '2026-03-05T12:00:00Z' })
  const u = await account(s, 'A')
  const { status, headers, body } = await u.get('/export')
  expect(status).toBe(200)
  expect(headers.get('content-type')).toBe('application/json; charset=utf-8')
  expect(headers.get('content-disposition')).toBe('attachment; filename="liftjack-export-2026-03-05.json"')
  expect(headers.get('cache-control')).toBe('no-store')
  const catalog = { id: u.catalog, name: 'Catalog A', slug: 'slug-A' }
  const { weight_logs, food_logs, saved_foods, workouts, programs, ...rest } = body
  expect(rest).toEqual({
    schema_version: 1, exported_at: '2026-03-05T12:00:00Z', app_version: 'test', units: { weight: 'lb', distance: 'm', duration: 's' },
    settings: {
      weight_unit: 'lbs', calorie_target: 2000, protein_target: 150, carb_target: 250, fat_target: 65, timezone: 'America/New_York', display_name: 'A',
      hide_weight: false, hide_food: false,
    },
    custom_exercises: [{
      id: u.custom, custom_uuid: 'uuid-A', name: 'Custom A', muscle_group: '', secondary_muscles: ['biceps'], category: 'strength', equipment: '', tracking_type: 'weight_reps',
      description: '', instructions: ['step one'], archived_at: null, merged_into_id: null, created_at: '2026-01-02T03:04:05Z',
    }],
    tracking_overrides: [{ exercise: catalog, tracking_type: 'reps' }],
  })
  const day = u.program.days[0].id
  const set = { reps: 0, weight: 0, duration: 0, distance: 0, rpe: 0, is_warmup: false }
  expect(workouts).toEqual([{
    id: workouts[0].id, name: 'Push A', notes: 'felt "good", A', duration: 3900, started_at: '2026-03-01T02:30:00Z', tz_offset_minutes: -300, created_at: '2026-03-05T12:00:00Z',
    program_id: u.program.id, program_day_id: day,
    exercises: [
      { exercise: catalog, order_index: 0, notes: 'note A', rest_seconds: 120, superset_group: 1, sets: [
        { ...set, set_number: 1, reps: 10, weight: 45, is_warmup: true }, { ...set, set_number: 2, reps: 5, weight: 220.462262185, duration: 30, distance: 100, rpe: 8.5 },
      ] },
      { exercise: { id: u.custom, name: 'Custom A', custom_uuid: 'uuid-A' }, order_index: 1, notes: '', rest_seconds: 0, superset_group: 1, sets: [{ ...set, set_number: 1, reps: 8, weight: 100 }] },
    ],
  }])
  expect(programs).toEqual([{
    id: u.program.id, name: 'Program A', notes: 'pn', created_at: '2026-03-05T12:00:00Z',
    days: [{ id: day, order_index: 0, name: 'Day A', is_rest_day: false, exercises: [{ exercise: catalog, order_index: 0, notes: '', rest_seconds: 0, superset_group: null, sets: [
      { set_number: 1, target_reps: 5, target_weight: 135, suggested_weight: 140, suggested_reps: 5, suggested_is_pr: false, target_duration: 90, target_distance: 1500.5 },
    ] }] }],
  }])
  expect(food_logs[0]).toMatchObject({ logged_at: '2026-03-01T08:00:00Z', client_id: null })
  // Whatever columns these tables get.
  for (const [table, [row]] of Object.entries({ weight_logs, food_logs, saved_foods }) as [string, any[]][]) {
    const columns = s.ctx.db.all<{ name: string }>('SELECT name FROM pragma_table_info(?)', table).map((c) => c.name)
    expect(Object.keys(row).sort()).toEqual(columns.filter((c) => c !== 'user_id').sort())
  }
})

test('every table is exported, or left out on purpose', () => {
  const omitted = [
    'users', 'refresh_tokens', // credentials
    'active_sessions', // a draft, which becomes a workout
    'deleted_workout_client_ids', 'deleted_log_client_ids', 'schema_version', 'sqlite_sequence', 'meta', // the server's own
    'exercise_translations', // the catalog's
    'exercise_photos', // pictures, not rows
  ]
  const tables = server().ctx.db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'").map((t) => t.name)
  expect([...omitted, ...Object.keys(EXPORTED)].sort()).toEqual(expect.arrayContaining(tables))
})

test('an export holds no secret and nothing of another account', async () => {
  const s = server()
  const a = await account(s, 'AAA')
  await account(s, 'BBB', 'kg')
  s.ctx.db.run("UPDATE users SET google_sub = 'SUB-MARKER-' || id")
  for (const format of ['json', 'csv']) {
    const { body } = await a.get(`/export?format=${format}`)
    const text = typeof body === 'string' ? body : JSON.stringify(body)
    expect(text).toContain('AAA')
    expect(text).not.toMatch(/BBB|MARKER|google|token|example\.com/)
  }
  expect((await a.get('/export?format=xml')).body.code).toBe('INVALID_EXPORT_FORMAT')
})

test('the CSV has a row per set, at the clock where the workout was', async () => {
  const s = server()
  const u = await account(s, 'A', 'kg')
  createWorkout(s.ctx, u.id, { name: 'Tokyo', started_at: '2026-03-02T00:00:00Z', tz_offset_minutes: 540, duration: 45, exercises: [{ exercise_id: u.catalog }] })
  const { id } = createWorkout(s.ctx, u.id, { name: 'Unknown', started_at: '2026-07-03T02:30:00Z', duration: 7384 })
  s.ctx.db.run('UPDATE workouts SET tz_offset_minutes = NULL WHERE id = ?', id)
  const { headers, body } = await u.get('/export?format=csv')
  expect(headers.get('content-type')).toBe('text/csv; charset=utf-8')
  const push = ['2026-02-28 21:30:00', 'Push A', '1h 5m']
  const end = ['3900', '-05:00']
  expect(csv(body)).toEqual([
    ['Date', 'Workout Name', 'Duration', 'Exercise Name', 'Set Order', 'Weight (kg)', 'Reps', 'Distance (meters)', 'Seconds', 'Notes', 'Workout Notes', 'RPE', 'Superset', 'Tracking Type', 'Duration (s)', 'UTC Offset'],
    [...push, 'Catalog A', 'W', '20.41', '10', '0', '0', 'note A', 'felt "good", A', '', '1', 'reps', ...end],
    [...push, 'Catalog A', '1', '100', '5', '100', '30', 'note A', 'felt "good", A', '8.5', '1', 'reps', ...end],
    [...push, 'Custom A', '1', '45.36', '8', '0', '0', '', 'felt "good", A', '', '1', 'weight_reps', ...end],
    ['2026-03-02 09:00:00', 'Tokyo', '1m', 'Catalog A', '', '', '', '', '', '', '', '', '', 'reps', '45', '+09:00'],
    ['2026-07-02 22:30:00', 'Unknown', '2h 3m', '', '', '', '', '', '', '', '', '', '', '', '7384', ''],
  ])
  s.ctx.db.run("UPDATE user_settings SET weight_unit = 'lbs'")
  const pounds = csv((await u.get('/export?format=csv')).body)
  expect(pounds.slice(0, 3).map((r) => r[5])).toEqual(['Weight (lb)', '45', '220.46'])
})

test('a text a spreadsheet would run as a formula is guarded', () => {
  for (const s of ['=1+1', '+1', '-1', '@x', '\tx', '\rx', "'=x", "''-x", "'-"]) expect(csvText(s)).toBe(`'${s}`)
  for (const s of ['plain', '', "'plain", 'a=b']) expect(csvText(s)).toBe(s)
})

test('a long history comes whole and in order, as it was when it was asked for', async () => {
  const s = server()
  const u = await s.user()
  const bench = s.exercise('Bench')
  const at = (i: number) => new Date(Date.UTC(2024, 0, 1) + i * 86_400_000).toISOString().replace('.000', '')
  s.ctx.db.tx(() => {
    for (let i = 119; i >= 0; i--) createWorkout(s.ctx, u.id, { name: `W${i} é`, started_at: at(i), exercises: [{ exercise_id: bench, sets: Array.from({ length: 30 }, () => ({ reps: i, weight: 100 })) }] })
    for (let i = 0; i < 1001; i++) s.ctx.db.run('INSERT INTO weight_logs (user_id, weight) VALUES (?, ?)', u.id, i)
  })
  const res = await s.app.request('/api/v1/export', { headers: { Authorization: `Bearer ${u.token}` } })
  const reader = res.body!.getReader()
  let sent = (await reader.read()).value!
  // What another request does while the file is on its way.
  s.ctx.db.run('DELETE FROM workouts')
  s.ctx.db.run('DELETE FROM weight_logs')
  let pieces = 1
  for (let r = await reader.read(); !r.done; r = await reader.read(), pieces++) sent = Buffer.concat([sent, r.value])
  expect(pieces).toBeGreaterThan(1)
  const { workouts, weight_logs } = JSON.parse(Buffer.from(sent).toString())
  expect(workouts.map((w: any) => w.name)).toEqual(Array.from({ length: 120 }, (_, i) => `W${i} é`))
  expect(workouts.every((w: any, i: number) => w.exercises[0].sets.length === 30 && w.exercises[0].sets[29].reps === i)).toBe(true)
  expect(weight_logs.map((w: any) => w.weight)).toEqual(Array.from({ length: 1001 }, (_, i) => i))
})

test('a read that fails is an error, not half a file', async () => {
  function* broken() {
    yield 'x'.repeat(1 << 20)
    throw new Error('disk')
  }
  expect(() => snapshot(broken())).toThrow('disk')
  const s = server()
  const u = await account(s, 'A')
  s.ctx.db.script('ALTER TABLE saved_foods RENAME TO gone')
  const { error } = console
  console.error = () => {}
  const res = await u.get('/export')
  console.error = error
  expect([res.status, res.body.code, res.headers.get('content-disposition')]).toEqual([500, 'INTERNAL_ERROR', null])
})

test('the CSV comes back in through the import, and a second time adds nothing', async () => {
  for (const unit of ['lbs', 'kg']) {
    const s = server()
    const a = await account(s, 'A', unit)
    const file = (await a.get('/export?format=csv')).body
    const send = async () => {
      const form = new FormData()
      form.set('file', new File([file], 'liftjack.csv'))
      const res = await s.app.request('/api/v1/import', { method: 'POST', body: form, headers: { Authorization: `Bearer ${a.token}` } })
      return ((await res.json()) as any).data
    }
    expect(await send()).toMatchObject({ imported: 0, skipped_duplicates: 1 })
    s.ctx.db.run('DELETE FROM workouts')
    expect(await send()).toMatchObject({ imported: 1, warnings: [] })
    expect(await send()).toMatchObject({ imported: 0, skipped_duplicates: 1 })
    const [w] = (await a.get('/workouts')).data
    expect(w).toMatchObject({ name: 'Push A', notes: 'felt "good", A', duration: 3900, started_at: '2026-03-01T02:30:00Z', tz_offset_minutes: -300 })
    expect(w.exercises.map((e: any) => [e.exercise.name, e.notes, e.superset_group])).toEqual([['Catalog A', 'note A', 1], ['Custom A', undefined, 1]])
    const [warmup, heavy] = w.exercises[0].sets
    expect(warmup).toMatchObject({ reps: 10, is_warmup: true })
    expect(heavy).toMatchObject({ reps: 5, duration: 30, distance: 100, rpe: 8.5, is_warmup: false })
    expect(heavy.weight).toBeCloseTo(220.462, 2)
  }
})
