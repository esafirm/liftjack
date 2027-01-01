import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { Ctx } from './context.ts'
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
const PAGES: Record<string, string> = {
  signin: '/google', password: '/settings/password', email: '/settings/email', delete: '/settings',
}

export const googleEnabled = ({ config }: Ctx) => config.signInSite !== ''
/** Only a subdomain of the site gets its cookie, so a local server has no button. */
export const googleOffered = (c: Context, ctx: Ctx) =>
  googleEnabled(ctx) && new URL(c.req.url).hostname.endsWith(`.${new URL(ctx.config.signInSite).hostname}`)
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

/** Sends the browser to the site, which sends it on to Google to pick an account. */
export function startGoogle(c: Context, ctx: Ctx) {
  const to = c.req.query('to') ?? ''
  const at = seconds(ctx)
  const start: Start = { type: 'google_start', to: Object.hasOwn(PAGES, to) ? to : 'signin', at, exp: at + LIFE }
  put(c, 'google_start', sign(ctx.config.jwtSecret, start))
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
    const { sub, email } = await identify(ctx, session)
    const ticket: Ticket = { type: 'google', sub, email, exp: seconds(ctx) + LIFE }
    put(c, 'google', sign(ctx.config.jwtSecret, ticket))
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

/** Who this browser showed to be at Google in the last ten minutes. */
export function googleIdentity(c: Context, ctx: Ctx): Identity | undefined {
  const ticket = readToken<Ticket>(ctx, take(c, 'google') ?? '')
  return ticket?.type === 'google' ? { sub: ticket.sub, email: ticket.email } : undefined
}
/** Once it has been used. */
export const forgetGoogle = (c: Context) => {
  if (take(c, 'google')) drop(c, 'google')
}
