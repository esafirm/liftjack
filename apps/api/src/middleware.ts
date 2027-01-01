import type { MiddlewareHandler } from 'hono'
import type { AppEnv, Ctx } from './context.ts'
import { ApiError } from './errors.ts'
import { readToken } from './token.ts'

/** Lets a request through when its access token is genuine and the account still stands behind it. */
export const signedIn = (ctx: Ctx): MiddlewareHandler<AppEnv> => async (c, next) => {
  const header = c.req.header('Authorization') ?? ''
  if (!header.startsWith('Bearer ')) throw new ApiError('SIGN_IN_REQUIRED')
  const claims = readToken(ctx, header.slice(7))
  if (!claims) throw new ApiError('SESSION_INVALID')
  if (claims.type !== 'access') throw new ApiError('WRONG_TOKEN_TYPE')
  const user = ctx.db.get<{ token_version: number }>('SELECT token_version FROM users WHERE id = ?', claims.user_id)
  if (!user) throw new ApiError('SESSION_INVALID')
  if (Math.max(1, claims.ver ?? 1) !== user.token_version) throw new ApiError('SESSION_EXPIRED')
  c.set('uid', claims.user_id)
  c.set('email', claims.email)
  await next()
}
