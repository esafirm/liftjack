import { expect, test } from 'vitest'
import { dayIn, isDay, offsetMinutes } from '../src/time.ts'
import { bool, int, list, number, object, parse, text } from '../src/validate.ts'
import { server } from './server.ts'

test('health answers, and an unknown or unsigned call has a code', async () => {
  const s = server()
  expect(await (await s.app.request('/health')).json()).toEqual({ status: 'ok' })
  expect((await s.call('GET', '/me')).body).toEqual({ error: 'You need to sign in to do that.', code: 'SIGN_IN_REQUIRED' })
  expect((await s.call('GET', '/me', undefined, 'x.y.z')).body.code).toBe('SESSION_INVALID')
})

test('a token stops working once the account signs out everywhere', async () => {
  const s = server()
  const u = await s.user()
  s.ctx.db.run('UPDATE users SET token_version = 2 WHERE id = ?', u.id)
  expect((await u.get('/nothing')).body.code).toBe('SESSION_EXPIRED')
})

test('a transaction that throws leaves nothing behind', () => {
  const { ctx } = server()
  const add = () => ctx.db.run("INSERT INTO users (email, password_hash) VALUES ('a@b.co', 'x')")
  expect(() => ctx.db.tx(() => { add(); throw new Error('no') })).toThrow('no')
  expect(ctx.db.all('SELECT * FROM users')).toEqual([])
})

const schema = object({
  name: text({ required: true, max: 5 }), on: bool(), target: number({ optional: true, gt: 0 }),
  sets: list(object({ reps: int({ gte: 0, lte: 1000 }) }), { max: 2 }),
})
const failure = (v: unknown) => {
  try {
    parse(schema, v)
  } catch (e: any) {
    return [e.status, e.message, e.params]
  }
}
test('a body is read by the rules the clients know', () => {
  expect(parse(schema, { name: 'Row' })).toEqual({ name: 'Row', on: false, target: undefined, sets: [] })
  expect(failure({ name: 'Row', sets: [{ reps: 'x' }] })).toEqual([400, 'Sets.0.reps must be a number.', { field: 'sets.0.reps' }])
  expect(failure({ name: '', sets: [{ reps: 2000 }] })).toEqual([422, 'Name is a required field. Reps must be 1000 or less.', {
    violations: [{ code: 'REQUIRED', params: { field: 'name' } }, { code: 'ABOVE_MAXIMUM', params: { field: 'reps', max: 1000 } }],
  }])
})

test('days and zones', () => {
  expect(isDay('2026-02-30')).toBe(false)
  expect(offsetMinutes('America/New_York', new Date('2026-07-01T12:00:00Z'))).toBe(-240)
  expect(dayIn('Asia/Jakarta', new Date('2026-12-31T18:00:00Z'))).toBe('2027-01-01')
})
