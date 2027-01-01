import { expect, test, vi } from 'vitest'
import { startSession } from '../src/stores/refresh.ts'
import { accountById } from '../src/stores/users.ts'
import { newSession } from '../src/token.ts'
import { server, type Answer } from './server.ts'

type Server = ReturnType<typeof server>

/** From an address of its own, so only the test of that limit meets it. */
let addresses = 0
const from = (address = `203.0.113.${++addresses}`) => ({ 'CF-Connecting-IP': address })
/** A new session of the one account. */
const signIn = (s: Server) => {
  const uid = s.ctx.db.get<{ id: number }>("SELECT id FROM users WHERE email = 'a@example.com'")?.id ?? s.ctx.db.run("INSERT INTO users (email) VALUES ('a@example.com')").id
  return startSession(s.ctx, accountById(s.ctx, uid)!)
}
const refresh = (s: Server, token: string) => s.call('POST', '/auth/refresh', { refresh_token: token }, undefined, from())
const me = async (s: Server, token: string) => (await s.call('GET', '/me', undefined, token)).status
const outcome = (a: Answer) => [a.status, a.body.code]

test('info says what this server has', async () => {
  expect((await server().call('GET', '/info')).data).toEqual({
    name: 'Liftjack', version: 'test', registration_open: true,
    workout_client_id: true, log_client_id: true,
  })
  expect((await server({ config: { registration: 'closed' } }).call('GET', '/info')).data.registration_open).toBe(false)
})

test('each auth route takes ten calls an address, then one each six seconds', async () => {
  const s = server()
  const call = (path: string, address: string) => s.call('POST', `/auth/${path}`, {}, undefined, from(address))
  for (let i = 0; i < 10; i++) expect((await call('logout', '198.51.100.1')).status).toBe(422)
  const limited = await call('logout', '198.51.100.1')
  expect([...outcome(limited), limited.headers.get('Retry-After')]).toEqual([429, 'RATE_LIMITED', '6'])
  expect((await call('logout', '198.51.100.2')).status).toBe(422)
  expect((await call('refresh', '198.51.100.1')).status).toBe(401)
  s.setNow('2026-12-16T12:00:06Z')
  expect((await call('logout', '198.51.100.1')).status).toBe(422)
})

test('a refresh gives a new pair, and the old token again for ten minutes', async () => {
  const s = server()
  const first = signIn(s)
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
  const stolen = signIn(s)
  s.setNow('2026-12-16T12:00:30Z')
  const current = (await refresh(s, stolen.refresh_token)).data
  s.setNow('2026-12-16T12:10:31Z')
  expect(outcome(await refresh(s, stolen.refresh_token))).toEqual([401, 'SESSION_EXPIRED'])
  expect(outcome(await refresh(s, current.refresh_token))).toEqual([401, 'SESSION_EXPIRED'])
  expect(await me(s, current.token)).toBe(401)
  expect(await me(s, signIn(s).token)).toBe(200)
  expect(warn).toHaveBeenCalledOnce()
  warn.mockRestore()
})

test('what a refresh refuses', async () => {
  const s = server()
  const a = signIn(s)
  for (const token of ['', 'garbage', a.token]) expect(outcome(await refresh(s, token))).toEqual([401, 'SESSION_INVALID'])
  // Genuine, but never recorded.
  expect(outcome(await refresh(s, newSession(s.ctx, { id: 1, email: 'a@example.com', tokenVersion: 1 }).refresh))).toEqual([401, 'SESSION_INVALID'])
  s.ctx.db.run('DELETE FROM users')
  expect(outcome(await refresh(s, a.refresh_token))).toEqual([401, 'SESSION_INVALID'])
})

test('a new session clears the expired ones', async () => {
  const s = server()
  signIn(s)
  s.setNow('2027-02-16T12:00:00Z')
  signIn(s)
  expect(s.ctx.db.get('SELECT COUNT(*) AS n FROM refresh_tokens')).toEqual({ n: 1 })
})

test('signing out ends its own session and answers the same for any token', async () => {
  const s = server()
  signIn(s)
  const [here, there] = [signIn(s), signIn(s)]
  // An access token ends nothing.
  for (const token of [here.refresh_token, here.refresh_token, 'garbage', there.token]) {
    const a = await s.call('POST', '/auth/logout', { refresh_token: token }, undefined, from())
    expect([a.status, a.data]).toEqual([200, { logged_out: true }])
  }
  expect(outcome(await refresh(s, here.refresh_token))).toEqual([401, 'SESSION_INVALID'])
  expect((await refresh(s, there.refresh_token)).status).toBe(200)
  expect((await s.call('POST', '/auth/logout', {}, undefined, from())).status).toBe(422)
})
