import { DurableObject } from 'cloudflare:workers'
import { createApp } from './app.ts'
import { seedCatalog } from './catalog.ts'
import type { Config, Ctx } from './context.ts'
import { durableDb } from './db.ts'
import { seedDemo } from './demo.ts'
import { ranged } from './range.ts'
import { migrate } from './schema.ts'

export type Env = {
  DATABASE: DurableObjectNamespace<Database>
  ASSETS: Fetcher
  JWT_SECRET?: string
  JWT_EXPIRY?: string
  REGISTRATION?: string
  DEMO_MODE?: string
  INVITE_CODE?: string
  TERMS_URL?: string
  PRIVACY_URL?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  VERSION?: string
}

function configOf(env: Env): Config {
  const secret = env.JWT_SECRET ?? ''
  if (secret.length < 32) throw new Error('Set JWT_SECRET to at least 32 characters: wrangler secret put JWT_SECRET')
  const registration = env.REGISTRATION ?? 'first-user'
  return {
    jwtSecret: secret,
    jwtExpiry: Number(env.JWT_EXPIRY) || 3600,
    // Anything else would silently open the door.
    registration: registration === 'open' || registration === 'first-user' ? registration : 'closed',
    demoMode: env.DEMO_MODE === 'true',
    inviteCode: env.INVITE_CODE ?? '',
    termsUrl: env.TERMS_URL ?? '',
    privacyUrl: env.PRIVACY_URL ?? '',
    googleClientId: env.GOOGLE_CLIENT_ID ?? '',
    googleClientSecret: env.GOOGLE_CLIENT_SECRET ?? '',
    version: env.VERSION ?? 'dev',
  }
}

/** The one database, and the API that runs beside it. */
export class Database extends DurableObject<Env> {
  private app: ReturnType<typeof createApp> | undefined

  constructor(state: DurableObjectState, env: Env) {
    super(state, env)
    state.blockConcurrencyWhile(async () => {
      const ctx: Ctx = { db: durableDb(state.storage), config: configOf(env), now: () => new Date(), fetch: (...a) => fetch(...a) }
      migrate(ctx.db)
      seedCatalog(ctx.db)
      if (ctx.config.demoMode) await seedDemo(ctx)
      this.app = createApp(ctx)
    })
  }

  override fetch(request: Request): Response | Promise<Response> {
    return this.app!.fetch(request)
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    // Only Cloudflare sets this header, so a local server stays on http.
    if (request.headers.get('cf-visitor')?.includes('"http"')) {
      url.protocol = 'https:'
      return Response.redirect(url.href, 308)
    }
    const { pathname } = url
    if (pathname === '/health' || pathname.startsWith('/api/')) {
      return env.DATABASE.get(env.DATABASE.idFromName('main')).fetch(request)
    }
    if (/^\/clips\/[\w-]+\.mp4$/.test(pathname)) {
      const headers = new Headers(request.headers)
      headers.delete('range')
      return ranged(request, await env.ASSETS.fetch(new Request(request.url, { method: request.method, headers })))
    }
    // Only what is not a file gets here. A missing script must not get the page, which would be kept as it for a year.
    if (/^\/(_expo|assets)\/|\.\w+$/.test(pathname)) return new Response('Not found', { status: 404 })
    return env.ASSETS.fetch(new Request(new URL('/', request.url), request))
  },
} satisfies ExportedHandler<Env>
