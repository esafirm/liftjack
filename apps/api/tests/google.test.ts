import { expect, test } from 'vitest'
import type { Config } from '../src/context.ts'
import { server } from './server.ts'

const ORIGIN = 'https://lift.example.com'
const PASSWORD = 'correct horse battery'
const SITE = 'https://example.com'
const ON = { signInSite: SITE }

/** A server whose sign-in site answers for `person`, and a browser that keeps its cookies. */
function setup(config: Partial<Config> = {}) {
  const person: Record<string, unknown> = { sub: 'g-1', email: 'Sam@Gmail.com', name: 'Sam', picture: '' }
  /** Who the site made each of its sessions for. */
  const sessions = new Map<string, Record<string, unknown>>()
  /** What it answers instead, to get it wrong. */
  const site: { answer?: () => Response } = {}
  const s = server({
    config: { ...ON, ...config },
    fetch: async (url, init) => {
      expect(String(url)).toBe(`${SITE}/api/auth/me`)
      expect(init!.redirect).toBe('manual')
      const session = new Headers(init!.headers).get('Cookie')!.replace(/^mn_session=/, '')
      return site.answer?.() ?? Response.json({ user: sessions.get(session) ?? null })
    },
  })
  const at = () => Math.floor(s.ctx.now().getTime() / 1000)
  const payload = (claims: object) => Buffer.from(JSON.stringify(claims)).toString('base64url')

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
    const start = async (to = 'signin') => new URL((await call('GET', `/auth/google/start?to=${to}`)).to)
    const back = () => call('GET', '/auth/google/callback')
    /** What the site leaves once Google said who it is. */
    function signIn(iat = at()) {
      const session = `${payload({ ...person, iat })}.signature-${sessions.size}`
      sessions.set(session, { ...person })
      jar.set('mn_session', session)
    }
    async function google(to?: string) {
      await start(to)
      signIn()
      return back()
    }
    const finish = (body = {}) => call('POST', '/auth/google/finish', body)
    return { call, start, back, signIn, google, finish, jar }
  }
  return { ...s, person, site, at, payload, browser }
}

test('is off without a site to ask, and offered only on its subdomains', async () => {
  const off = server()
  expect((await off.call('GET', '/info')).data).not.toHaveProperty('google_sign_in')
  expect((await off.call('GET', '/auth/google/start')).status).toBe(401)
  const s = setup()
  expect((await s.browser().call('GET', '/info')).data.google_sign_in).toBe(true)
  for (const origin of ['http://localhost:8787', 'https://notexample.com', 'https://lift.example.com.evil.example']) {
    expect((await s.browser(origin).call('GET', '/info')).data).not.toHaveProperty('google_sign_in')
  }
})

test('signs someone new up, without a password, then in again', async () => {
  const s = setup({ registration: 'first-user' })
  const b = s.browser()
  const site = await b.start()
  expect(site.origin + site.pathname).toBe(`${SITE}/api/auth/login`)
  expect(Object.fromEntries(site.searchParams)).toEqual({ next: `${ORIGIN}/api/v1/auth/google/callback` })
  b.signIn()
  const back = await b.back()
  expect([back.status, back.to]).toEqual([302, '/google?google=ok'])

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
  const other = s.browser()
  other.signIn()
  expect((await other.back()).to).toBe('/google?google=failed')
  await b.google()
  expect((await b.back()).to).toBe('/google?google=failed')
  expect((await other.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')
  expect([...b.jar.keys()].sort()).toEqual(['__Host-google', 'mn_session'])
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
  const b = setup().browser('http://lift.example.com:8789')
  expect((await b.google()).to).toBe('/google?google=ok')
  expect((await b.finish()).status).toBe(200)
})

test('a session from before is no answer, as Google was closed', async () => {
  const s = setup()
  const b = s.browser()
  await b.start('email')
  expect((await b.back()).to).toBe('/settings/email?google=cancelled')
  b.signIn(s.at() - 1)
  await b.start('email')
  expect((await b.back()).to).toBe('/settings/email?google=cancelled')
  for (const session of ['', 'x', '.', 'bnVsbA.x', `${s.payload({ iat: 'soon' })}.x`]) {
    await b.start()
    b.jar.set('mn_session', session)
    expect((await b.back()).to).toBe('/google?google=cancelled')
  }
  expect((await b.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')
})

test('the site has the last word on whose session it is', async () => {
  const s = setup()
  const b = s.browser()
  // As fresh as can be, but the site never made it.
  await b.start()
  b.jar.set('mn_session', `${s.payload({ sub: 'g-9', email: 'kim@gmail.com', iat: s.at() })}.forged`)
  expect((await b.back()).to).toBe('/google?google=failed')
  for (const answer of [
    () => new Response('down', { status: 503 }), () => new Response(null, { status: 302, headers: { Location: 'https://evil.example' } }), () => new Response('<html>'), () => Response.json({}),
    () => Response.json({ user: { sub: '', email: 'sam@gmail.com' } }), () => Response.json({ user: { sub: 'g-1' } }),
  ]) {
    s.site.answer = answer
    expect((await b.google()).to).toBe('/google?google=failed')
  }
  expect((await b.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')
})

test('leaves the session of the site alone', async () => {
  const b = setup().browser()
  const cookies = [...(await b.google()).headers.getSetCookie(), ...(await b.finish()).headers.getSetCookie()]
  expect(cookies.length).toBeGreaterThan(1)
  for (const cookie of cookies) expect(cookie).not.toContain('mn_session')
})

test('goes back to where it was asked from, and nowhere else', async () => {
  const s = setup()
  const b = s.browser()
  expect((await b.google('delete')).to).toBe('/settings?google=ok')
  for (const to of ['https://evil.example', '__proto__', 'constructor', '']) expect((await b.google(encodeURIComponent(to))).to).toBe('/google?google=ok')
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
