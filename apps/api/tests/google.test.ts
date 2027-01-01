import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import type { Config } from '../src/context.ts'
import { server } from './server.ts'

const ORIGIN = 'https://lift.example'
const PASSWORD = 'correct horse battery'
const ON = { googleClientId: 'client-id', googleClientSecret: 'client-secret' }

/** A server whose Google answers for `person`, and a browser that keeps its cookies. */
function setup(config: Partial<Config> = {}) {
  const person: Record<string, unknown> = { sub: 'g-1', email: 'Sam@Gmail.com', email_verified: true }
  /** What the id token says besides, to get it wrong. */
  const claims: Record<string, unknown> = {}
  const asked: URLSearchParams[] = []
  let nonce = ''
  const s = server({
    config: { ...ON, ...config },
    fetch: async (url, init) => {
      expect(String(url)).toBe('https://oauth2.googleapis.com/token')
      asked.push(init!.body as URLSearchParams)
      const token = { iss: 'https://accounts.google.com', aud: 'client-id', exp: s.ctx.now().getTime() / 1000 + 60, nonce, ...person, ...claims }
      return Response.json({ id_token: `h.${Buffer.from(JSON.stringify(token)).toString('base64url')}.s` })
    },
  })

  function browser(origin = ORIGIN) {
    const jar = new Map<string, string>()
    async function call(method: string, path: string, body?: unknown, token?: string) {
      const res = await s.app.request(path.startsWith('http') ? path : `${origin}/api/v1${path}`, {
        method,
        headers: {
          Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
          ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      for (const cookie of res.headers.getSetCookie()) {
        const [, name, value] = /^([^=]+)=([^;]*)/.exec(cookie)!
        if (/Max-Age=0/.test(cookie)) jar.delete(name!)
        else jar.set(name!, value!)
      }
      const json: any = res.status === 302 ? undefined : await res.json()
      return { status: res.status, body: json, data: json?.data, headers: res.headers, to: res.headers.get('Location') ?? '' }
    }
    /** To Google, which sends it back. */
    async function toGoogle(to = 'signin') {
      const google = new URL((await call('GET', `/auth/google/start?to=${to}`)).to)
      nonce = google.searchParams.get('nonce')!
      return google
    }
    async function google(to?: string) {
      const { searchParams } = await toGoogle(to)
      return call('GET', `/auth/google/callback?code=c-1&state=${searchParams.get('state')}`)
    }
    const finish = (body = {}) => call('POST', '/auth/google/finish', body)
    return { call, toGoogle, google, finish, jar }
  }
  return { ...s, person, claims, asked, browser }
}

test('is off, and not offered, until both settings are there', async () => {
  const off = server({ config: { googleClientId: 'client-id' } })
  expect((await off.call('GET', '/info')).data).not.toHaveProperty('google_sign_in')
  expect((await off.call('GET', '/auth/google/start')).status).toBe(401)
  expect((await server({ config: ON }).call('GET', '/info')).data.google_sign_in).toBe(true)
})

test('signs someone new up, without a password, then in again', async () => {
  const s = setup({ registration: 'first-user' })
  const b = s.browser()
  const google = await b.toGoogle()
  expect(google.origin + google.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
  expect(Object.fromEntries(google.searchParams)).toMatchObject({
    client_id: 'client-id', redirect_uri: `${ORIGIN}/api/v1/auth/google/callback`, response_type: 'code', scope: 'openid email', code_challenge_method: 'S256',
  })
  const back = await b.call('GET', `/auth/google/callback?code=c-1&state=${google.searchParams.get('state')}`)
  expect([back.status, back.to]).toEqual([302, '/google?google=ok'])
  expect(Object.fromEntries(s.asked[0]!)).toMatchObject({
    grant_type: 'authorization_code', code: 'c-1', client_id: 'client-id', client_secret: 'client-secret', redirect_uri: `${ORIGIN}/api/v1/auth/google/callback`,
  })
  expect(createHash('sha256').update(s.asked[0]!.get('code_verifier')!).digest('base64url')).toBe(google.searchParams.get('code_challenge'))

  const a = await b.finish()
  expect(a.data.user).toMatchObject({ email: 'Sam@Gmail.com', is_admin: true, has_password: false })
  expect((await b.call('GET', '/me', undefined, a.data.token)).status).toBe(200)
  // Used up.
  expect((await b.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')

  // Google's id counts, not the address. The closed door is for new accounts only.
  s.person.email = 'sam@work.example'
  await b.google()
  expect((await b.finish()).data.user).toMatchObject({ id: a.data.user.id, email: 'Sam@Gmail.com' })
  Object.assign(s.person, { sub: 'g-2', email: 'kim@gmail.com' })
  await b.google()
  expect((await b.finish()).body.code).toBe('REGISTRATION_CLOSED')
})

test('an account without a password has none to sign in with', async () => {
  const s = setup()
  const b = s.browser()
  await b.google()
  await b.finish()
  for (const password of ['x', "''", 'scrypt$']) {
    expect((await s.call('POST', '/auth/login', { email: 'sam@gmail.com', password })).body.code).toBe('INVALID_CREDENTIALS')
  }
  // Nor is it another Google account's by having its address.
  s.person.sub = 'g-2'
  await b.google()
  expect((await b.finish({ password: 'x' })).body.code).toBe('EMAIL_TAKEN')
})

test('connects an account that has the address only with its password', async () => {
  const s = setup()
  const made = await s.call('POST', '/auth/register', { email: 'sam@gmail.com', password: PASSWORD })
  const b = s.browser()
  await b.google()
  expect((await b.finish()).body).toMatchObject({ code: 'GOOGLE_ACCOUNT_EXISTS', params: { email: 'sam@gmail.com' } })
  expect((await b.finish({ password: 'wrong' })).body.code).toBe('INVALID_CREDENTIALS')
  expect((await b.finish({ password: PASSWORD })).data.user).toMatchObject({ id: made.data.user.id, has_password: true })
  await b.google()
  expect((await b.finish()).data.user.id).toBe(made.data.user.id)
})

test('guesses at that password are limited like at sign-in', async () => {
  const s = setup()
  await s.call('POST', '/auth/register', { email: 'sam@gmail.com', password: PASSWORD })
  const b = s.browser()
  await b.google()
  const codes = []
  for (let i = 0; i < 6; i++) codes.push((await b.finish({ password: 'wrong' })).body.code)
  expect(codes).toEqual([...Array(5).fill('INVALID_CREDENTIALS'), 'RATE_LIMITED'])
})

test('a new account still needs the invite code and the agreement', async () => {
  const s = setup({ inviteCode: 'iron', termsUrl: 'https://t.example', privacyUrl: 'https://p.example' })
  const b = s.browser()
  await b.google()
  expect((await b.finish()).body.code).toBe('INVITE_CODE_INVALID')
  expect((await b.finish({ invite_code: 'iron' })).body.code).toBe('CONSENT_REQUIRED')
  expect((await b.finish({ invite_code: 'iron', consent: true })).status).toBe(200)
  expect(s.ctx.db.get<{ consent_at: string | null }>('SELECT consent_at FROM users')!.consent_at).not.toBeNull()
})

test('only the browser that started it can come back, and only it can finish', async () => {
  const s = setup()
  const b = s.browser()
  const google = await b.toGoogle()
  const callback = `/auth/google/callback?code=c-1&state=${google.searchParams.get('state')}`
  const other = s.browser()
  expect((await other.call('GET', callback)).to).toBe('/google?google=failed')
  await other.toGoogle()
  expect((await other.call('GET', callback)).to).toBe('/google?google=failed')
  expect(s.asked).toHaveLength(0)
  await b.google()
  expect((await other.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')
  expect([...b.jar.keys()]).toEqual(['__Host-google'])
})

test('its cookies are out of reach of scripts and other sites, and last ten minutes', async () => {
  const s = setup()
  const b = s.browser()
  const back = await b.google()
  const cookie = back.headers.getSetCookie().find((c) => c.startsWith('__Host-google='))!
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=600']) expect(cookie).toContain(part)
  s.setNow('2026-12-16T12:11:00Z')
  expect((await b.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')
  // Not a token of any other kind.
  expect((await s.call('GET', '/me', undefined, b.jar.get('__Host-google'))).status).toBe(401)
})

test('a local server on plain http works too', async () => {
  const b = setup().browser('http://localhost:8789')
  expect((await b.google()).to).toBe('/google?google=ok')
  expect((await b.finish()).status).toBe(200)
})

test.each([
  ['issuer', { iss: 'https://evil.example' }], ['audience', { aud: 'another-app' }], ['expiry', { exp: 1 }], ['nonce', { nonce: 'another' }],
  ['subject', { sub: '' }], ['email', { email_verified: false }],
])('refuses an id token with the wrong %s', async (_, wrong) => {
  const s = setup()
  Object.assign(s.claims, wrong)
  const b = s.browser()
  expect((await b.google()).to).toBe('/google?google=failed')
  expect((await b.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')
})

test('goes back to where it was asked from, and nowhere else', async () => {
  const s = setup()
  const b = s.browser()
  expect((await b.google('delete')).to).toBe('/settings?google=ok')
  for (const to of ['https://evil.example', '__proto__', 'constructor', '']) expect((await b.google(encodeURIComponent(to))).to).toBe('/google?google=ok')
  const { searchParams } = await b.toGoogle('email')
  expect((await b.call('GET', `/auth/google/callback?error=access_denied&state=${searchParams.get('state')}`)).to).toBe('/settings/email?google=cancelled')
})

test('without a password, Google confirms a change to the account, and the same person at Google', async () => {
  const s = setup()
  const b = s.browser()
  await b.google()
  let { token } = (await b.finish()).data
  const changes = [['PUT', '/me/password', { new_password: PASSWORD }], ['PUT', '/me/email', { email: 'new@example.com' }], ['DELETE', '/me', {}]] as const
  for (const [method, path, body] of changes) expect((await b.call(method, path, body, token)).body.code).toBe('GOOGLE_CONFIRM_REQUIRED')
  s.person.sub = 'g-2'
  await b.google('password')
  for (const [method, path, body] of changes) expect((await b.call(method, path, body, token)).body.code).toBe('GOOGLE_CONFIRM_REQUIRED')

  s.person.sub = 'g-1'
  await b.google('email')
  const moved = await b.call('PUT', '/me/email', { email: 'new@example.com' }, token)
  expect(moved.data.user.email).toBe('new@example.com')
  token = moved.data.token
  // One confirmation, one change.
  expect((await b.call('DELETE', '/me', {}, token)).body.code).toBe('GOOGLE_CONFIRM_REQUIRED')

  await b.google('password')
  const set = await b.call('PUT', '/me/password', { new_password: PASSWORD }, token)
  expect(set.data.user.has_password).toBe(true)
  // From now on it is the password.
  expect((await b.call('DELETE', '/me', {}, set.data.token)).body).toMatchObject({ code: 'VALIDATION_FAILED', params: { violations: [{ code: 'REQUIRED', params: { field: 'current_password' } }] } })
  expect((await b.call('DELETE', '/me', { current_password: PASSWORD }, set.data.token)).status).toBe(200)
})
