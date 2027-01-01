import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { Ctx } from './context.ts'
import { readToken, sign } from './token.ts'

/** Who Google says it is. `sub` never changes, the address can. */
export type Identity = { sub: string; email: string }
type Ticket = Identity & { type: 'google'; exp: number }

const LIFE = 10 * 60
/** Where the app goes on after Google, by the name it asked with: never an address from the request. */
const PAGES: Record<string, string> = {
  signin: '/google', password: '/settings/password', email: '/settings/email', delete: '/settings',
}

export const googleEnabled = ({ config }: Ctx) => config.googleClientId !== '' && config.googleClientSecret !== ''

// The browser alone holds both cookies, so nobody can hand it a sign-in that was started or finished elsewhere.
// Plain http is only ever a local server, where a browser may refuse a secure cookie.
const isHttps = (c: Context) => new URL(c.req.url).protocol === 'https:'
const put = (c: Context, name: string, value: string) =>
  setCookie(c, name, value, { path: '/', httpOnly: true, sameSite: 'Lax', maxAge: LIFE, ...(isHttps(c) && { secure: true, prefix: 'host' as const }) })
const take = (c: Context, name: string) => (isHttps(c) ? getCookie(c, name, 'host') : getCookie(c, name))
const drop = (c: Context, name: string) => {
  deleteCookie(c, name, { path: '/', ...(isHttps(c) && { secure: true, prefix: 'host' as const }) })
}

/** What goes to Google comes from the cookie's secret, so nothing has to be kept here in between. */
function secretsOf(ctx: Ctx, secret: string) {
  const derive = (name: string) => createHmac('sha256', ctx.config.jwtSecret).update(`google ${name} ${secret}`).digest('base64url')
  return { state: derive('state'), nonce: derive('nonce'), verifier: derive('verifier') }
}
const callbackOf = (c: Context) => `${new URL(c.req.url).origin}/api/v1/auth/google/callback`

/** Sends the browser to Google to pick an account. */
export function startGoogle(c: Context, ctx: Ctx) {
  const to = c.req.query('to') ?? ''
  const secret = randomBytes(32).toString('base64url')
  const { state, nonce, verifier } = secretsOf(ctx, secret)
  put(c, 'google_start', `${Object.hasOwn(PAGES, to) ? to : 'signin'}.${secret}`)
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: ctx.config.googleClientId,
    redirect_uri: callbackOf(c),
    response_type: 'code',
    scope: 'openid email',
    prompt: 'select_account',
    state,
    nonce,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  })}`)
}

/** Google sends the browser back here. What it says about the person goes into a cookie, and the app goes on from there. */
export async function finishGoogle(c: Context, ctx: Ctx) {
  const [to = '', secret = ''] = (take(c, 'google_start') ?? '').split('.')
  drop(c, 'google_start')
  const back = (outcome: 'ok' | 'cancelled' | 'failed') => c.redirect(`${Object.hasOwn(PAGES, to) ? PAGES[to] : PAGES.signin}?google=${outcome}`)
  const { state, nonce, verifier } = secretsOf(ctx, secret)
  const given = Buffer.from(c.req.query('state') ?? '')
  if (!secret || given.length !== state.length || !timingSafeEqual(given, Buffer.from(state))) return back('failed')
  if (c.req.query('error') === 'access_denied') return back('cancelled')
  const code = c.req.query('code')
  if (!code) return back('failed')
  try {
    const { sub, email } = await identify(ctx, { code, code_verifier: verifier, redirect_uri: callbackOf(c) }, nonce)
    const ticket: Ticket = { type: 'google', sub, email, exp: Math.floor(ctx.now().getTime() / 1000) + LIFE }
    put(c, 'google', sign(ctx.config.jwtSecret, ticket))
    return back('ok')
  } catch (err) {
    console.error('google sign-in:', err instanceof Error ? err.message : err)
    return back('failed')
  }
}

async function identify(ctx: Ctx, grant: Record<string, string>, nonce: string): Promise<Identity> {
  const { googleClientId, googleClientSecret } = ctx.config
  const res = await ctx.fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ ...grant, grant_type: 'authorization_code', client_id: googleClientId, client_secret: googleClientSecret }),
    signal: AbortSignal.timeout(10_000),
  })
  const answer = (await res.json()) as { id_token?: string; error?: string }
  if (!res.ok || !answer.id_token) throw new Error(`token endpoint answered ${res.status} ${answer.error ?? ''}`)
  // It came straight from Google over TLS, which OpenID Connect takes in place of checking its signature.
  const claims = JSON.parse(Buffer.from(answer.id_token.split('.')[1] ?? '', 'base64url').toString())
  const wrong = !['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss) ? 'issuer'
    : claims.aud !== googleClientId ? 'audience'
      : !(claims.exp > ctx.now().getTime() / 1000) ? 'expiry'
        : claims.nonce !== nonce ? 'nonce'
          : typeof claims.sub !== 'string' || !claims.sub ? 'subject'
            : typeof claims.email !== 'string' || claims.email_verified !== true ? 'email'
              : undefined
  if (wrong) throw new Error(`id token has the wrong ${wrong}`)
  return { sub: claims.sub, email: claims.email }
}

/** Who this browser showed to be at Google in the last ten minutes. */
export function googleIdentity(c: Context, ctx: Ctx): Identity | undefined {
  const ticket = readToken<Ticket>(ctx, take(c, 'google') ?? '')
  return ticket?.type === 'google' ? { sub: ticket.sub, email: ticket.email } : undefined
}
/** Once it has been used. */
export const forgetGoogle = (c: Context) => {
  if (take(c, 'google')) drop(c, 'google')
}
