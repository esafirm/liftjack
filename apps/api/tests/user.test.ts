import { beforeAll, expect, test } from 'vitest'
import { hashPassword } from '../src/password.ts'
import { startSession } from '../src/stores/refresh.ts'
import { accountById, changePassword, deleteUser } from '../src/stores/users.ts'
import { server, type Answer } from './server.ts'

const PASSWORD = 'password123'
const NEW = 'a-new-password-9'
let hash: string
beforeAll(async () => { hash = await hashPassword(PASSWORD) })

type Server = ReturnType<typeof server>
/** A user whose password is PASSWORD, with the tokens of another device. */
async function person(s: Server, email?: string) {
  const u = await s.user(email)
  s.ctx.db.run('UPDATE users SET password_hash = ? WHERE id = ?', hash, u.id)
  return { ...u, other: startSession(s.ctx, accountById(s.ctx, u.id)!) }
}
let addresses = 0
const refresh = (s: Server, token: string) =>
  s.call('POST', '/auth/refresh', { refresh_token: token }, undefined, { 'CF-Connecting-IP': `203.0.113.${++addresses}` })
const status = async (s: Server, token: string) => (await s.call('GET', '/me', undefined, token)).status
const outcome = (a: Answer) => [a.status, a.body.code]

test('a new password keeps this device and signs the others out', async () => {
  const s = server()
  const [u, bystander] = [await person(s), await person(s)]
  const a = await u.put('/me/password', { current_password: PASSWORD, new_password: NEW })
  expect(a.status).toBe(200)
  expect(Object.keys(a.data).sort()).toEqual(['refresh_token', 'token', 'user'])
  expect(await status(s, a.data.token)).toBe(200)
  expect((await refresh(s, a.data.refresh_token)).status).toBe(200)
  expect(await status(s, u.other.token)).toBe(401)
  expect(outcome(await refresh(s, u.other.refresh_token))).toEqual([401, 'SESSION_EXPIRED'])
  expect(await status(s, bystander.token)).toBe(200)
  const login = (password: string) => s.call('POST', '/auth/login', { email: u.email, password })
  expect([(await login(PASSWORD)).status, (await login(NEW)).status]).toEqual([401, 200])
})

test('a password change that fails ends nothing', async () => {
  const s = server()
  const u = await person(s)
  const change = (current_password: string, new_password: string) => u.put('/me/password', { current_password, new_password })
  expect(outcome(await change('wrong', NEW))).toEqual([401, 'WRONG_CURRENT_PASSWORD'])
  expect(outcome(await change(PASSWORD, 'short'))).toEqual([422, 'VALIDATION_FAILED'])
  expect(outcome(await change(PASSWORD, PASSWORD))).toEqual([400, 'PASSWORD_UNCHANGED'])
  expect(outcome(await change(PASSWORD, 'ü'.repeat(37)))).toEqual([400, 'PASSWORD_TOO_LONG'])
  expect((await refresh(s, u.other.refresh_token)).status).toBe(200)
})

test('of two password changes at once only one is told it worked', async () => {
  const s = server()
  const u = await person(s)
  const both = await Promise.all([NEW, `${NEW}-2`].map((p) => u.put('/me/password', { current_password: PASSWORD, new_password: p })))
  expect(both.map((a) => a.status).sort()).toEqual([200, 409])
  expect(accountById(s.ctx, u.id)!.tokenVersion).toBe(2)
  expect(() => changePassword(s.ctx, u.id, hash, 'x')).toThrow('changed elsewhere')
})

test('wrong passwords of a signed-in caller are limited, right ones are not', async () => {
  const s = server()
  const [u, other] = [await person(s), await person(s)]
  const same = (p: typeof u, current_password: string) => p.put('/me/email', { email: p.email, current_password })
  for (let i = 0; i < 6; i++) expect((await same(u, PASSWORD)).status).toBe(200)
  for (let i = 0; i < 5; i++) expect((await same(u, 'wrong')).status).toBe(401)
  const limited = await same(u, PASSWORD)
  expect([limited.status, limited.headers.get('Retry-After')]).toEqual([429, '60'])
  expect((await same(other, 'wrong')).status).toBe(401)
})

test('another address ends the other sessions, another letter case or the same one does not', async () => {
  const s = server()
  const u = await person(s, 'carter@example.com')
  const move = (token: string, email: string, current_password = PASSWORD) => s.call('PUT', '/me/email', { email, current_password }, token)
  expect((await move(u.token, 'carter@example.com')).data.user.email).toBe('carter@example.com')
  const cased = await move(u.token, 'Carter@Example.com')
  expect(cased.data.user.email).toBe('Carter@Example.com')
  expect(await status(s, u.other.token)).toBe(200)
  const moved = await move(u.token, 'new@example.com')
  expect([moved.status, moved.data.user.email]).toEqual([200, 'new@example.com'])
  expect(await status(s, moved.data.token)).toBe(200)
  expect(await status(s, u.other.token)).toBe(401)
})

test('only the right password learns that an address is taken', async () => {
  const s = server()
  const u = await person(s)
  await s.user('Taken@example.com')
  const move = (email: string, current_password: string) => u.put('/me/email', { email, current_password })
  expect(outcome(await move('taken@example.com', 'wrong'))).toEqual([401, 'WRONG_CURRENT_PASSWORD'])
  expect(outcome(await move('taken@example.com', PASSWORD))).toEqual([409, 'EMAIL_TAKEN'])
  expect(outcome(await move('not-an-address', PASSWORD))).toEqual([422, 'VALIDATION_FAILED'])
  expect((await u.get('/me')).data.email).toBe(u.email)
})

test('the demo account can not be changed, however often one tries', async () => {
  const s = server({ config: { demoMode: true } })
  const u = await person(s, 'demo@liftjack.local')
  for (let i = 0; i < 6; i++) {
    expect(outcome(await u.put('/me/password', { current_password: PASSWORD, new_password: NEW }))).toEqual([403, 'DEMO_ACCOUNT_PROTECTED'])
  }
  expect((await u.put('/me/email', { current_password: PASSWORD, email: 'x@example.com' })).status).toBe(403)
  expect((await u.delete('/me', { current_password: PASSWORD })).status).toBe(403)
})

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

  expect(outcome(await u.delete('/me', { current_password: 'wrong' }))).toEqual([401, 'WRONG_CURRENT_PASSWORD'])
  expect(outcome(await u.delete('/me', {}))).toEqual([422, 'VALIDATION_FAILED'])
  expect(counts()).toEqual(before)
  expect((await u.delete('/me', { current_password: PASSWORD })).data).toEqual({ deleted: true })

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
