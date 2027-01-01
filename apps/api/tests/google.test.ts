import { expect, test } from 'vitest'
import type { Config } from '../src/context.ts'
import { server } from './server.ts'

const ORIGIN = 'https://lift.example.com'
const SITE = 'https://example.com'

/** A server whose sign-in site answers for `person`, and a browser that keeps its cookies. */
function setup(config: Partial<Config> = {}) {
  const person: Record<string, unknown> = { sub: 'g-1', email: 'Sam@Gmail.com', name: 'Sam', picture: '' }
  /** Who the site made each of its sessions for. */
  const sessions = new Map<string, Record<string, unknown>>()
  /** What it answers instead, to get it wrong. */
  const site: { answer?: () => Response } = {}
  const s = server({
    config: { signInSite: SITE, ...config },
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
    const start = async (to = 'signin') => new URL((await call('GET', `/auth/google/start?to=${to}`)).to, origin)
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

test('signs someone new up, then in again', async () => {
  const s = setup({ registration: 'first-user' })
  const b = s.browser()
  const site = await b.start()
  expect(site.origin + site.pathname).toBe(`${SITE}/api/auth/login`)
  expect(Object.fromEntries(site.searchParams)).toEqual({ next: `${ORIGIN}/api/v1/auth/google/callback` })
  b.signIn()
  const back = await b.back()
  expect([back.status, back.to]).toEqual([302, '/google?google=ok'])

  const a = await b.finish()
  expect(a.data.user).toMatchObject({ email: 'Sam@Gmail.com' })
  expect((await b.call('GET', '/me', undefined, a.data.token)).status).toBe(200)
  // Used up.
  expect((await b.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')

  // Google's id counts, and the address follows it. The closed door is for new accounts only.
  s.person.email = 'sam@work.example'
  await b.google()
  expect((await b.finish()).data.user).toMatchObject({ id: a.data.user.id, email: 'sam@work.example' })
  Object.assign(s.person, { sub: 'g-2', email: 'kim@gmail.com' })
  await b.google()
  expect((await b.finish()).body.code).toBe('REGISTRATION_CLOSED')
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
  await b.start('delete')
  expect((await b.back()).to).toBe('/settings?google=cancelled')
  b.signIn(s.at() - 1)
  await b.start('delete')
  expect((await b.back()).to).toBe('/settings?google=cancelled')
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

test('first-user takes only the first account', async () => {
  const one = setup({ registration: 'first-user' })
  const tickets = []
  for (const sub of ['g-1', 'g-2']) {
    Object.assign(one.person, { sub, email: `${sub}@gmail.com` })
    const b = one.browser()
    await b.google()
    tickets.push(b)
  }
  expect((await Promise.all(tickets.map((b) => b.finish()))).map((a) => a.status).sort()).toEqual([200, 403])
  expect(one.ctx.db.get('SELECT COUNT(*) AS n FROM user_settings')).toEqual({ n: 1 })
})

test('an account with that address and no Google yet is the same person, one with another Google is not', async () => {
  const s = setup()
  const { id } = await s.user('sam@gmail.com')
  const b = s.browser()
  await b.google()
  expect((await b.finish()).data.user.id).toBe(id)
  s.person.sub = 'g-2'
  await b.google()
  expect((await b.finish()).body.code).toBe('EMAIL_TAKEN')
})

test('an address another account still has does not move', async () => {
  const s = setup()
  const b = s.browser()
  await b.google()
  await b.finish()
  await s.user('kim@gmail.com')
  s.person.email = 'kim@gmail.com'
  await b.google()
  expect((await b.finish()).data.user.email).toBe('Sam@Gmail.com')
})

test('DEV_SIGN_IN takes anyone at their word, on localhost only', async () => {
  const s = setup({ devSignIn: true })
  const local = s.browser('http://localhost:8787')
  const back = await local.call('GET', '/auth/google/start?as=kim@example.com')
  expect([back.status, back.to]).toEqual([302, '/google?google=ok'])
  expect((await local.finish()).data.user.email).toBe('kim@example.com')
  expect((await local.start('delete')).pathname).toBe('/settings')
  expect((await local.finish()).data.user.email).toBe('demo@liftjack.local')

  const live = s.browser()
  expect((await live.start('signin')).origin).toBe(SITE)
  expect((await live.finish()).body.code).toBe('GOOGLE_SIGN_IN_EXPIRED')
  expect((await setup().browser('http://localhost:8787').start()).origin).toBe(SITE)
})
