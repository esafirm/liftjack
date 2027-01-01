import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import type { AppEnv, Ctx } from './context.ts'
import { ApiError, type CodeId } from './errors.ts'
import { signedIn } from './middleware.ts'
import { activeSessionRoutes } from './routes/active-session.ts'
import { authRoutes } from './routes/auth.ts'
import { exerciseCustomRoutes } from './routes/exercise-custom.ts'
import { exercisePhotosRoutes } from './routes/exercise-photos.ts'
import { exercisesRoutes } from './routes/exercises.ts'
import { exportRoutes } from './routes/export.ts'
import { foodRoutes } from './routes/food.ts'
import { importRoutes } from './routes/import.ts'
import { programsRoutes } from './routes/programs.ts'
import { statsRoutes } from './routes/stats.ts'
import { userRoutes } from './routes/user.ts'
import { weightRoutes } from './routes/weight.ts'
import { workoutsRoutes } from './routes/workouts.ts'

const MB = 1 << 20
/** The body a path may have and what a larger one is told, 1 MB for the others. */
const BODY_LIMITS: [path: RegExp, max: number, code: CodeId][] = [
  // 20 MB of file, and the form around it.
  [/^\/api\/v1\/import(\/preview)?$/, 21 * MB, 'IMPORT_FILE_TOO_LARGE'],
  [/^\/api\/v1\/exercises\/\d+\/photo$/, 10 * MB, 'PHOTO_TOO_LARGE'],
  [/^\/api\/v1\/(workouts|programs|active-session)(\/\d+)?$/, 4 * MB, 'BODY_TOO_LARGE'],
]
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
}

/** The whole API over one database. Runs in the Durable Object, and in Node for the tests. */
export function createApp(ctx: Ctx) {
  const app = new Hono<AppEnv>()

  app.onError((err, c) => {
    const known = err instanceof ApiError ? err : undefined
    // The path only: a query or a body can hold what someone typed.
    if (!known) console.error(`${c.req.method} ${c.req.path}:`, err)
    const e = known ?? new ApiError('INTERNAL_ERROR')
    return Response.json(e.body(), {
      status: e.status,
      headers: { ...(e.status === 503 ? { 'Retry-After': '2' } : {}), ...e.options.headers },
    })
  })

  app.use(async (c, next) => {
    await next()
    for (const [name, value] of Object.entries(HEADERS)) c.header(name, value)
    // Someone's own data: no cache keeps it unless the route says so.
    if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store')
  })
  app.use(cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Origin', 'Content-Type', 'Authorization'],
    exposeHeaders: ['Retry-After'],
  }))
  app.use((c, next) => {
    const [, maxSize, code] = BODY_LIMITS.find(([path]) => path.test(c.req.path)) ?? [/./, MB, 'BODY_TOO_LARGE' as const]
    return bodyLimit({
      maxSize,
      onError: () => {
        throw new ApiError(code)
      },
    })(c, next)
  })

  app.get('/health', (c) => {
    ctx.db.get('SELECT 1')
    return c.json({ status: 'ok' })
  })

  const api = new Hono<AppEnv>()
  // Public: each says itself which of its routes need an account.
  authRoutes(api, ctx)
  exercisePhotosRoutes(api, ctx)
  // Everything below needs one.
  api.use(signedIn(ctx))
  userRoutes(api, ctx)
  activeSessionRoutes(api, ctx)
  weightRoutes(api, ctx)
  foodRoutes(api, ctx)
  exercisesRoutes(api, ctx)
  exerciseCustomRoutes(api, ctx)
  programsRoutes(api, ctx)
  workoutsRoutes(api, ctx)
  importRoutes(api, ctx)
  exportRoutes(api, ctx)
  statsRoutes(api, ctx)
  app.route('/api/v1', api)
  return app
}
