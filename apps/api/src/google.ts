import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { Ctx } from './context.ts'
import { DEMO_EMAIL } from './demo.ts'
import { readToken, sign } from './token.ts'

// Google is asked by another site of ours (SIGN_IN_SITE), which does it for all its subdomains. It leaves its
// session in a cookie this server gets too, and says at /api/auth/me whose that is, so no secret is shared.
const SITE_SESSION = 'mn_session'

/** Who Google says it is. `sub` never changes, the address can. */
export type Identity = { sub: string; email: string }
type Ticket = Identity & { type: 'google'; exp: number }
type Start = { type: 'google_start'; to: string; at: number; exp: number }

const LIFE = 10 * 60
/** Where the app goes on after Google, by the name it asked with: never an address from the request. */
const PAGES: Record<string, string> = { signin: '/google', delete: '/settings' }

const seconds = (ctx: Ctx) => Math.floor(ctx.now().getTime() / 1000)

// The browser alone holds both cookies, so nobody can hand it a sign-in that was started or finished elsewhere.
// Plain http is only ever a local server, where a browser may refuse a secure cookie.
const isHttps = (c: Context) => new URL(c.req.url).protocol === 'https:'
const put = (c: Context, name: string, value: string) =>
  setCookie(c, name, value, { path: '/', httpOnly: true, sameSite: 'Lax', maxAge: LIFE, ...(isHttps(c) && { secure: true, prefix: 'host' as const }) })
const take = (c: Context, name: string) => (isHttps(c) ? getCookie(c, name, 'host') : getCookie(c, name))
const drop = (c: Context, name: string) => {
  deleteCookie(c, name, { path: '/', ...(isHttps(c) && { secure: true, prefix: 'host' as const }) })
}
const putTicket = (c: Context, ctx: Ctx, { sub, email }: Identity) =>
  put(c, 'google', sign(ctx.config.jwtSecret, { type: 'google', sub, email, exp: seconds(ctx) + LIFE } satisfies Ticket))

/**
 * The site only comes back to its own subdomains, so a server on this computer can have DEV_SIGN_IN, which takes
 * anyone at their word. The host is checked too: a deployed server never answers as localhost.
 */
const isDev = (c: Context, ctx: Ctx) => ctx.config.devSignIn && ['localhost', '127.0.0.1'].includes(new URL(c.req.url).hostname)

/** Sends the browser to the site, which sends it on to Google to pick an account. */
export function startGoogle(c: Context, ctx: Ctx) {
  const asked = c.req.query('to') ?? ''
  const to = Object.hasOwn(PAGES, asked) ? asked : 'signin'
  if (isDev(c, ctx)) {
    const email = c.req.query('as') || DEMO_EMAIL
    putTicket(c, ctx, { sub: `dev:${email}`, email })
    return c.redirect(`${PAGES[to]}?google=ok`)
  }
  const at = seconds(ctx)
  put(c, 'google_start', sign(ctx.config.jwtSecret, { type: 'google_start', to, at, exp: at + LIFE } satisfies Start))
  const next = `${new URL(c.req.url).origin}/api/v1/auth/google/callback`
  return c.redirect(`${ctx.config.signInSite}/api/auth/login?${new URLSearchParams({ next })}`)
}

/** The site sends the browser back here. Who it is goes into a cookie, and the app goes on from there. */
export async function finishGoogle(c: Context, ctx: Ctx) {
  const start = readToken<Start>(ctx, take(c, 'google_start') ?? '')
  drop(c, 'google_start')
  if (start?.type !== 'google_start') return c.redirect(`${PAGES.signin}?google=failed`)
  const back = (outcome: 'ok' | 'cancelled' | 'failed') => c.redirect(`${PAGES[start.to]}?google=${outcome}`)

  const session = getCookie(c, SITE_SESSION) ?? ''
  // A session lasts a month. Only one made since the start says that someone was at Google just now: with an
  // older one, or none, they closed it.
  if (!(madeAt(session) >= start.at)) return back('cancelled')
  try {
    putTicket(c, ctx, await identify(ctx, session))
    return back('ok')
  } catch (err) {
    console.error('google sign-in:', err instanceof Error ? err.message : err)
    return back('failed')
  }
}

/** When a session was made, in Unix seconds. Believed only once the site has recognised the session it is from. */
function madeAt(session: string): number {
  try {
    return Number(JSON.parse(Buffer.from(session.split('.')[0]!, 'base64url').toString()).iat)
  } catch {
    return NaN
  }
}

async function identify(ctx: Ctx, session: string): Promise<Identity> {
  const res = await ctx.fetch(`${ctx.config.signInSite}/api/auth/me`, {
    headers: { Cookie: `${SITE_SESSION}=${session}` },
    // The cookie goes nowhere else. Workers don't know 'error', and a redirect isn't ok either.
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`the sign-in site answered ${res.status}`)
  const { user } = (await res.json()) as { user?: { sub?: unknown; email?: unknown } | null }
  if (typeof user?.sub !== 'string' || !user.sub || typeof user.email !== 'string' || !user.email) throw new Error('the sign-in site knows no such session')
  return { sub: user.sub, email: user.email }
}

/** Who this browser showed to be at Google in the last ten minutes. Good for one use: forgetGoogle ends it. */
export function googleIdentity(c: Context, ctx: Ctx): Identity | undefined {
  const ticket = readToken<Ticket>(ctx, take(c, 'google') ?? '')
  return ticket?.type === 'google' ? { sub: ticket.sub, email: ticket.email } : undefined
}
export const forgetGoogle = (c: Context) => drop(c, 'google')
