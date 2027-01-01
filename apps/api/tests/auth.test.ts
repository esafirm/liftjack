import { expect, test, vi } from 'vitest'
import { checkPassword, hashPassword } from '../src/password.ts'
import { createUser } from '../src/stores/users.ts'
import { newSession } from '../src/token.ts'
import { server, type Answer } from './server.ts'

const PASSWORD = 'password123'
const INVITE = 'a-long-invite-code'
type Server = ReturnType<typeof server>

/** From an address of its own, so only the test of that limit meets it. */
let addresses = 0
const from = (address = `203.0.113.${++addresses}`) => ({ 'CF-Connecting-IP': address })
const register = (s: Server, email: string, extra: object = {}) => s.call('POST', '/auth/register', { email, password: PASSWORD, ...extra }, undefined, from())
const login = (s: Server, email: string, password = PASSWORD, address?: string) => s.call('POST', '/auth/login', { email, password }, undefined, from(address))
const refresh = (s: Server, token: string) => s.call('POST', '/auth/refresh', { refresh_token: token }, undefined, from())
const me = async (s: Server, token: string) => (await s.call('GET', '/me', undefined, token)).status
const outcome = (a: Answer) => [a.status, a.body.code]
const users = (s: Server) => s.ctx.db.get<{ n: number }>('SELECT COUNT(*) AS n FROM users')!.n

test('a password is checked against its salted hash', async () => {
  const [a, b] = await Promise.all([hashPassword('pässword'), hashPassword('pässword')])
  expect(a).toMatch(/^scrypt\$32768\$8\$3\$[\w-]{22}\$[\w-]{43}$/)
  expect(a).not.toBe(b)
  expect(await Promise.all([checkPassword('pässword', a), checkPassword('password', a), checkPassword('x', undefined), checkPassword('none', 'none')]))
    .toEqual([true, false, false, false])
})

test('an unknown address costs the same work as a wrong password', async () => {
  const hash = await hashPassword(PASSWORD)
  const time = async (h: string | undefined) => {
    const runs: number[] = []
    for (let i = 0; i < 5; i++) {
      const start = performance.now()
      await checkPassword('wrong', h)
      runs.push(performance.now() - start)
    }
    return runs.sort((a, b) => a - b)[2]!
  }
  const ratio = (await time(hash)) / (await time(undefined))
  expect(ratio).toBeGreaterThan(1 / 3)
  expect(ratio).toBeLessThan(3)
})

test('info says what this server has', async () => {
  const s = server()
  const plain = {
    name: 'Liftjack', version: 'test', registration_open: true, demo_mode: false, custom_exercises: true, custom_exercise_photos: true,
    exercise_history: true, year_review: true, data_import: true, workout_client_id: true, log_client_id: true, onboarding: true, hide_sections: true,
  }
  expect((await s.call('GET', '/info')).data).toEqual(plain)
  const terms = { termsUrl: 'https://example.com/terms', privacyUrl: 'https://example.com/privacy' }
  expect((await server({ config: { inviteCode: INVITE, registration: 'closed', demoMode: true, ...terms } }).call('GET', '/info')).data)
    .toEqual({ ...plain, registration_open: false, demo_mode: true, invite_required: true, terms_url: terms.termsUrl, privacy_url: terms.privacyUrl })
})

test('registering signs in, and the first account is the admin', async () => {
  const s = server()
  const a = await register(s, 'New@Example.com')
  expect(a.status).toBe(201)
  expect(a.data.user).toEqual({ id: 1, email: 'New@Example.com', is_admin: true, has_password: true, created_at: expect.stringMatching(/^20\d\d-\d\d-\d\dT[\d:]{8}Z$/), updated_at: expect.any(String) })
  expect((await s.call('GET', '/me', undefined, a.data.token)).data).toEqual(a.data.user)
  expect((await s.call('GET', '/settings', undefined, a.data.token)).data.weight_unit).toBe('lbs')
  expect(outcome(await register(s, 'new@example.com'))).toEqual([409, 'EMAIL_TAKEN'])
  expect((await register(s, 'second@example.com')).data.user.is_admin).toBe(false)
})

test('the demo account is never the admin', async () => {
  const s = server()
  const demo = await register(s, 'Demo@liftjack.local')
  expect(demo.data.user.is_admin).toBe(false)
  s.ctx.db.run('UPDATE users SET is_admin = 1')
  expect((await s.call('GET', '/me', undefined, demo.data.token)).data.is_admin).toBe(false)
  expect((await register(s, 'owner@example.com')).data.user.is_admin).toBe(true)
})

test('what registration refuses', async () => {
  const s = server()
  const bad = await register(s, 'nope', { password: 'short' })
  expect(bad.status).toBe(422)
  expect(bad.body.params.violations).toEqual([
    { code: 'INVALID_EMAIL', params: { field: 'email' } }, { code: 'TOO_SHORT', params: { field: 'password', min: 8 } },
  ])
  // 72 bytes, not characters.
  expect(outcome(await register(s, 'a@example.com', { password: '😀'.repeat(19) }))).toEqual([400, 'PASSWORD_TOO_LONG'])
  expect((await register(s, 'a@example.com', { password: 'a'.repeat(72) })).status).toBe(201)
  expect(users(s)).toBe(1)
})

test('a closed server refuses before it reads the body', async () => {
  const s = server({ config: { registration: 'closed' } })
  expect(outcome(await s.call('POST', '/auth/register', 'not json'))).toEqual([403, 'REGISTRATION_CLOSED'])
  expect(users(s)).toBe(0)
})

test('first-user takes one account, also of two that register at once', async () => {
  const s = server({ config: { registration: 'first-user' } })
  const both = await Promise.all([register(s, 'a@example.com'), register(s, 'b@example.com')])
  expect(both.map((a) => a.status).sort()).toEqual([201, 403])
  expect(both.find((a) => a.status === 201)!.data.user.is_admin).toBe(true)
  expect((await s.call('GET', '/info')).data.registration_open).toBe(false)
  expect(outcome(await register(s, 'c@example.com'))).toEqual([403, 'REGISTRATION_CLOSED'])
  expect(s.ctx.db.get('SELECT COUNT(*) AS n FROM user_settings')).toEqual({ n: 1 })
})

test('an invite code is asked for before the password is looked at', async () => {
  const s = server({ config: { inviteCode: INVITE } })
  const missing = await register(s, 'a@example.com', { password: 'a'.repeat(80) })
  expect(outcome(missing)).toEqual([403, 'INVITE_CODE_INVALID'])
  expect((await register(s, 'a@example.com', { invite_code: 'wrong' })).body).toEqual(missing.body)
  expect((await register(s, 'a@example.com', { invite_code: ` ${INVITE} ` })).status).toBe(201)
})

test('consent is asked for and dated where there are terms', async () => {
  const s = server({ config: { termsUrl: 'https://example.com/t', privacyUrl: 'https://example.com/p' } })
  expect(outcome(await register(s, 'a@example.com', { consent: false }))).toEqual([422, 'CONSENT_REQUIRED'])
  expect((await register(s, 'a@example.com', { consent: true })).status).toBe(201)
  expect(s.ctx.db.get('SELECT consent_at FROM users')).toEqual({ consent_at: '2026-12-16 12:00:00' })
  const none = server()
  await register(none, 'a@example.com', { consent: true })
  expect(none.ctx.db.get('SELECT consent_at FROM users')).toEqual({ consent_at: null })
})

test('signing in ignores letter case and says the same for a wrong password and an unknown address', async () => {
  const s = server()
  await register(s, 'Carter@Example.com')
  const a = await login(s, 'carter@example.COM')
  expect([a.status, a.data.user.email]).toEqual([200, 'Carter@Example.com'])
  expect(await me(s, a.data.token)).toBe(200)
  const wrong = await login(s, 'carter@example.com', 'wrong-password')
  expect(outcome(wrong)).toEqual([401, 'INVALID_CREDENTIALS'])
  expect((await login(s, 'nobody@example.com')).body).toEqual(wrong.body)
})

test('each auth route takes ten calls an address, then one each six seconds', async () => {
  const s = server()
  const call = (path: string, address: string) => s.call('POST', `/auth/${path}`, {}, undefined, from(address))
  for (let i = 0; i < 10; i++) expect((await call('login', '198.51.100.1')).status).toBe(422)
  const limited = await call('login', '198.51.100.1')
  expect([...outcome(limited), limited.headers.get('Retry-After')]).toEqual([429, 'RATE_LIMITED', '6'])
  expect((await call('login', '198.51.100.2')).status).toBe(422)
  expect((await call('refresh', '198.51.100.1')).status).toBe(401)
  s.setNow('2026-12-16T12:00:06Z')
  expect((await call('login', '198.51.100.1')).status).toBe(422)
})

test('five wrong guesses from one address stop it, not the owner elsewhere', async () => {
  const s = server()
  await register(s, 'pair@example.com')
  for (let i = 0; i < 5; i++) expect((await login(s, 'pair@example.com', 'wrong', '198.51.100.1')).status).toBe(401)
  expect((await login(s, 'PAIR@example.com', PASSWORD, '198.51.100.1')).status).toBe(429)
  expect((await login(s, 'pair@example.com')).status).toBe(200)
})

test('twenty wrong guesses from many addresses stop all of them, and only for that account', async () => {
  const s = server()
  await register(s, 'victim@example.com')
  expect(await Promise.all(Array.from({ length: 20 }, () => login(s, 'Victim@Example.com', 'wrong').then((a) => a.status)))).toEqual(Array(20).fill(401))
  const limited = await login(s, 'victim@example.com')
  expect([limited.status, limited.headers.get('Retry-After')]).toEqual([429, '3'])
  expect((await login(s, 'other@example.com')).status).toBe(401)
}, 20_000)

test('right passwords spend nothing, and the demo account is not limited', async () => {
  const s = server({ config: { demoMode: true } })
  await register(s, 'busy@example.com')
  for (let i = 0; i < 7; i++) expect((await login(s, 'busy@example.com', PASSWORD, '198.51.100.9')).status).toBe(200)
  for (let i = 0; i < 7; i++) expect((await login(s, 'demo@liftjack.local', 'wrong', '198.51.100.8')).status).toBe(401)
})

test('a refresh gives a new pair, and the old token again for ten minutes', async () => {
  const s = server()
  const first = (await register(s, 'a@example.com')).data
  const second = (await refresh(s, first.refresh_token)).data
  expect(second.refresh_token).not.toBe(first.refresh_token)
  expect(await me(s, second.token)).toBe(200)
  s.setNow('2026-12-16T12:10:00Z')
  expect(await me(s, (await refresh(s, first.refresh_token)).data.token)).toBe(200)
  expect((await refresh(s, second.refresh_token)).status).toBe(200)
})

test('a spent token that comes back later ends every session', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const s = server()
  const stolen = (await register(s, 'a@example.com')).data
  s.setNow('2026-12-16T12:00:30Z')
  const current = (await refresh(s, stolen.refresh_token)).data
  s.setNow('2026-12-16T12:10:31Z')
  expect(outcome(await refresh(s, stolen.refresh_token))).toEqual([401, 'SESSION_EXPIRED'])
  expect(outcome(await refresh(s, current.refresh_token))).toEqual([401, 'SESSION_EXPIRED'])
  expect(await me(s, current.token)).toBe(401)
  expect(await me(s, (await login(s, 'a@example.com')).data.token)).toBe(200)
  expect(warn).toHaveBeenCalledOnce()
  warn.mockRestore()
})

test('what a refresh refuses', async () => {
  const s = server()
  const a = (await register(s, 'a@example.com')).data
  for (const token of ['', 'garbage', a.token]) expect(outcome(await refresh(s, token))).toEqual([401, 'SESSION_INVALID'])
  // Genuine, but never recorded.
  expect(outcome(await refresh(s, newSession(s.ctx, { id: 1, email: 'a@example.com', tokenVersion: 1 }).refresh))).toEqual([401, 'SESSION_INVALID'])
  s.ctx.db.run('DELETE FROM users')
  expect(outcome(await refresh(s, a.refresh_token))).toEqual([401, 'SESSION_INVALID'])
})

test('a new session clears the expired ones', async () => {
  const s = server()
  await register(s, 'a@example.com')
  s.setNow('2027-02-16T12:00:00Z')
  await login(s, 'a@example.com')
  expect(s.ctx.db.get('SELECT COUNT(*) AS n FROM refresh_tokens')).toEqual({ n: 1 })
})

test('signing out ends its own session and answers the same for any token', async () => {
  const s = server()
  await register(s, 'a@example.com')
  const [here, there] = [(await login(s, 'a@example.com')).data, (await login(s, 'a@example.com')).data]
  // An access token ends nothing.
  for (const token of [here.refresh_token, here.refresh_token, 'garbage', there.token]) {
    const a = await s.call('POST', '/auth/logout', { refresh_token: token }, undefined, from())
    expect([a.status, a.data]).toEqual([200, { logged_out: true }])
  }
  expect(outcome(await refresh(s, here.refresh_token))).toEqual([401, 'SESSION_INVALID'])
  expect((await refresh(s, there.refresh_token)).status).toBe(200)
  expect((await s.call('POST', '/auth/logout', {}, undefined, from())).status).toBe(422)
})

test('the store refuses a second first user whatever the route saw', () => {
  const s = server({ config: { registration: 'first-user' } })
  createUser(s.ctx, 'a@example.com', 'x', false)
  expect(() => createUser(s.ctx, 'b@example.com', 'x', false)).toThrow('Registration is closed')
  expect(users(s)).toBe(1)
})
