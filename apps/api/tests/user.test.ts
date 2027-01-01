import { expect, test } from 'vitest'
import { startSession } from '../src/stores/refresh.ts'
import { accountById, deleteUser } from '../src/stores/users.ts'
import { sign } from '../src/token.ts'
import { server, type Answer } from './server.ts'

type Server = ReturnType<typeof server>
/** A user of Google's, with the tokens of another device. `confirmed` is the header of a browser that came back from Google. */
async function person(s: Server) {
  const u = await s.user()
  s.ctx.db.run('UPDATE users SET google_sub = ? WHERE id = ?', `g-${u.id}`, u.id)
  const ticket = (sub: string) => ({ Cookie: `google=${sign(s.ctx.config.jwtSecret, { type: 'google', sub, email: u.email, exp: s.ctx.now().getTime() / 1000 + 60 })}` })
  return { ...u, other: startSession(s.ctx, accountById(s.ctx, u.id)!), confirmed: ticket(`g-${u.id}`), ticket }
}
let addresses = 0
const refresh = (s: Server, token: string) =>
  s.call('POST', '/auth/refresh', { refresh_token: token }, undefined, { 'CF-Connecting-IP': `203.0.113.${++addresses}` })
const outcome = (a: Answer) => [a.status, a.body.code]

test('deleting an account takes all it owns and nothing else', async () => {
  const s = server()
  const { db } = s.ctx
  const [u, other] = [await person(s), await person(s)]
  const bench = s.exercise('Bench')
  for (const { id } of [u, other]) {
    const own = db.run("INSERT INTO exercises (name, owner_user_id, custom_uuid, photo_id) VALUES ('Mine', ?, ?, ?)", id, `uuid-${id}`, `photo-${id}`).id
    db.run("INSERT INTO exercise_photos (id, user_id, type, data) VALUES (?, ?, 'image/png', ?)", `photo-${id}`, id, new Uint8Array([1]))
    db.run('INSERT INTO exercise_tracking_overrides VALUES (?, ?, ?)', id, own, 'reps')
    db.run("INSERT INTO active_sessions (user_id, data) VALUES (?, '{}')", id)
    db.run("INSERT INTO weight_logs (user_id, weight, logged_on) VALUES (?, 180, '2026-12-01')", id)
    db.run("INSERT INTO deleted_log_client_ids (user_id, client_id) VALUES (?, 'x')", id)
    const workout = db.run("INSERT INTO workouts (user_id, name) VALUES (?, 'w')", id).id
    const program = db.run("INSERT INTO programs (user_id, name) VALUES (?, 'p')", id).id
    for (const e of [own, bench]) {
      const row = db.run('INSERT INTO workout_exercises (workout_id, exercise_id) VALUES (?, ?)', workout, e).id
      db.run('INSERT INTO sets (workout_exercise_id) VALUES (?)', row)
      db.run('INSERT INTO program_exercises (program_id, exercise_id) VALUES (?, ?)', program, e)
    }
  }
  const tables = ['users', 'user_settings', 'refresh_tokens', 'exercise_photos', 'exercise_tracking_overrides', 'active_sessions', 'weight_logs',
    'deleted_log_client_ids', 'workouts', 'workout_exercises', 'sets', 'programs', 'program_exercises']
  const counts = () => tables.map((t) => db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`)!.n)
  const before = counts()

  expect(outcome(await u.delete('/me'))).toEqual([403, 'GOOGLE_CONFIRM_REQUIRED'])
  expect(outcome(await u.delete('/me', undefined, u.ticket('someone-else')))).toEqual([403, 'GOOGLE_CONFIRM_REQUIRED'])
  expect(counts()).toEqual(before)
  expect((await u.delete('/me', undefined, u.confirmed)).data).toEqual({ deleted: true })

  expect(counts()).toEqual(before.map((n) => n / 2))
  expect(db.all('SELECT owner_user_id FROM exercises WHERE owner_user_id IS NOT NULL')).toEqual([{ owner_user_id: other.id }])
  expect(db.get('SELECT 1 AS here FROM exercises WHERE id = ?', bench)).toEqual({ here: 1 })
  expect(outcome(await u.get('/me'))).toEqual([401, 'SESSION_INVALID'])
  expect(outcome(await refresh(s, u.other.refresh_token))).toEqual([401, 'SESSION_INVALID'])
})

test('a custom exercise another account still uses stays', async () => {
  const s = server()
  const [u, other] = [await s.user(), await s.user()]
  const own = s.ctx.db.run("INSERT INTO exercises (name, owner_user_id) VALUES ('Mine', ?)", u.id).id
  const program = s.ctx.db.run("INSERT INTO programs (user_id, name) VALUES (?, 'p')", other.id).id
  s.ctx.db.run('INSERT INTO program_exercises (program_id, exercise_id) VALUES (?, ?)', program, own)
  deleteUser(s.ctx, u.id)
  expect(s.ctx.db.get('SELECT 1 AS here FROM exercises WHERE id = ?', own)).toEqual({ here: 1 })
})

const DEFAULTS = {
  weight_unit: 'lbs', calorie_target: 2000, protein_target: 150, carb_target: 250, fat_target: 65, timezone: 'UTC', display_name: '',
  hide_weight: false, hide_food: false, onboarded_at: null,
}

test('settings are defaults until set, and a PUT changes only what it holds', async () => {
  const s = server()
  const u = await s.user()
  s.ctx.db.run('DELETE FROM user_settings')
  expect((await u.get('/settings')).data).toEqual({ user_id: u.id, ...DEFAULTS })
  expect((await u.put('/settings', { weight_unit: 'kg', protein_target: 0 })).data).toEqual({ user_id: u.id, ...DEFAULTS, weight_unit: 'kg', protein_target: 0 })
  const changed = { calorie_target: 1800, timezone: 'Asia/Jakarta', display_name: '  Zoë 🏋️  ', hide_food: true }
  expect((await u.put('/settings', changed)).data)
    .toEqual({ user_id: u.id, ...DEFAULTS, ...changed, weight_unit: 'kg', protein_target: 0, display_name: 'Zoë 🏋️' })
  const cleared = await u.put('/settings', { display_name: ' ', hide_food: false, hide_weight: true, weight_unit: null })
  expect(cleared.data).toMatchObject({ display_name: '', hide_food: false, hide_weight: true, weight_unit: 'kg', calorie_target: 1800 })
  expect((await u.get('/settings')).data).toEqual(cleared.data)
})

test('the introduction is over once, and the first time counts', async () => {
  const s = server({ config: { jwtExpiry: 1e6 } })
  const u = await s.user()
  expect((await u.put('/settings', { onboarded: false })).data.onboarded_at).toBe(null)
  expect((await u.put('/settings', { onboarded: true })).data.onboarded_at).toBe('2026-12-16T12:00:00Z')
  s.setNow('2026-12-17T12:00:00Z')
  expect((await u.put('/settings', { onboarded: true })).data.onboarded_at).toBe('2026-12-16T12:00:00Z')
  expect((await u.put('/settings', { onboarded: false })).data.onboarded_at).toBe('2026-12-16T12:00:00Z')
})

test.each([
  [{ weight_unit: 'stone' }, 'INVALID_FIELDS'],
  [{ weight_unit: '' }, 'INVALID_FIELDS'],
  [{ protein_target: -5 }, 'INVALID_FIELDS'],
  [{ display_name: 'a'.repeat(61) }, 'INVALID_FIELDS'],
  [{ display_name: 'a\nb' }, 'DISPLAY_NAME_CONTROL_CHARS'],
  [{ timezone: '' }, 'TIMEZONE_EMPTY'],
  [{ timezone: 'Mars/Olympus' }, 'UNKNOWN_TIMEZONE'],
  [{ hide_weight: 1 }, 'NOT_TRUE_OR_FALSE'],
])('settings refuse %j', async (body, code) => {
  const s = server()
  const u = await s.user()
  expect(outcome(await u.put('/settings', { calorie_target: 1, ...body }))).toEqual([400, code])
  expect((await u.get('/settings')).data).toEqual({ user_id: u.id, ...DEFAULTS })
})

test('a name is measured without the spaces around it', async () => {
  const u = await server().user()
  expect((await u.put('/settings', { display_name: ` ${'é'.repeat(60)} ` })).data.display_name).toBe('é'.repeat(60))
  expect((await u.put('/settings', { display_name: 'a'.repeat(61) })).body.params.violations)
    .toEqual([{ code: 'TOO_LONG', params: { field: 'display_name', max: 60 } }])
})
