import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { finishGoogle, forgetGoogle, googleIdentity, startGoogle } from '../google.ts'
import { limitByAddress, Limiter } from '../ratelimit.ts'
import { revokeRefreshToken, spendRefreshToken, startSession } from '../stores/refresh.ts'
import { accountById, endSessions, registrationOpen, signInWithGoogle } from '../stores/users.ts'
import { readToken } from '../token.ts'
import { bodyOf, object, text } from '../validate.ts'

export function authRoutes(api: App, ctx: Ctx) {
  /** Each route has its own, so an app's refreshes never spend what its sign-in has. */
  const perAddress = () => limitByAddress(new Limiter(10, 10, ctx.now))

  api.get('/info', (c) => c.json({
    data: {
      name: 'Liftjack',
      version: ctx.config.version,
      registration_open: registrationOpen(ctx),
      workout_client_id: true,
      log_client_id: true,
    },
  }))

  api.get('/auth/google/start', perAddress(), (c) => startGoogle(c, ctx))
  api.get('/auth/google/callback', perAddress(), (c) => finishGoogle(c, ctx))

  // The app calls it once the browser is back.
  api.post('/auth/google/finish', perAddress(), (c) => {
    const google = googleIdentity(c, ctx)
    if (!google) throw new ApiError('GOOGLE_SIGN_IN_EXPIRED')
    const account = signInWithGoogle(ctx, google)
    forgetGoogle(c)
    return c.json({ data: { ...startSession(ctx, account), user: account.user } })
  })

  api.post('/auth/refresh', perAddress(), async (c) => {
    const { refresh_token } = await bodyOf(c, object({ refresh_token: text() }))
    const claims = readToken(ctx, refresh_token)
    const account = claims?.type === 'refresh' ? accountById(ctx, claims.user_id) : undefined
    if (!claims || !account) throw new ApiError('SESSION_INVALID')
    // A genuine token can be from before every session was ended.
    if (Math.max(1, claims.ver ?? 1) !== account.tokenVersion) throw new ApiError('SESSION_EXPIRED')
    // One without a jti is from before they were recorded, and is replaced by one that is.
    if (claims.jti) {
      const spent = spendRefreshToken(ctx, claims.jti, claims.user_id)
      if (spent === 'refused') throw new ApiError('SESSION_INVALID')
      if (spent === 'reused') {
        // There are two holders and no way to tell the owner from the thief, so both are signed out.
        endSessions(ctx, claims.user_id)
        console.warn(`auth: refresh token reuse for user ${claims.user_id}, sessions revoked`)
        throw new ApiError('SESSION_EXPIRED')
      }
    }
    return c.json({ data: startSession(ctx, account) })
  })

  // Public, as the access token has often expired by now. It says the same for any token, so it tells a prober nothing.
  api.post('/auth/logout', perAddress(), async (c) => {
    const { refresh_token } = await bodyOf(c, object({ refresh_token: text({ required: true }) }))
    const claims = readToken(ctx, refresh_token)
    if (claims?.type === 'refresh' && claims.jti) revokeRefreshToken(ctx, claims.jti, claims.user_id)
    return c.json({ data: { logged_out: true } })
  })
}
