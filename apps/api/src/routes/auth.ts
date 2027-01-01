import { createHash, timingSafeEqual } from 'node:crypto'
import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { checkPassword, hashPassword, passwordTooLong } from '../password.ts'
import { addressOf, limitByAddress, Limiter } from '../ratelimit.ts'
import { revokeRefreshToken, spendRefreshToken, startSession } from '../stores/refresh.ts'
import { accountByEmail, accountById, createUser, endSessions, isDemoEmail, registrationOpen, type Account } from '../stores/users.ts'
import { readToken } from '../token.ts'
import { bodyOf, bool, object, text } from '../validate.ts'

const REGISTER = object({
  email: text({ required: true, email: true }), password: text({ required: true, min: 8 }), invite_code: text(), consent: bool(),
})
const LOGIN = object({ email: text({ required: true, email: true }), password: text({ required: true }) })

/** Digests are compared, so the time doesn't tell how much of a code was right or how long it is. */
function inviteAccepted(wanted: string, given: string) {
  const digest = (s: string) => createHash('sha256').update(s).digest()
  return !wanted || timingSafeEqual(digest(wanted), digest(given.trim()))
}

export function authRoutes(api: App, ctx: Ctx) {
  const { config } = ctx
  const consentRequired = config.termsUrl !== '' && config.privacyUrl !== ''
  const answer = (account: Account) => ({ data: { ...startSession(ctx, account), user: account.user } })
  /** Each route has its own, so an app's refreshes never spend what its sign-in has. */
  const perAddress = () => limitByAddress(new Limiter(10, 10, ctx.now))
  // A guesser is stopped by the pair of address and account long before the account's own limit, which is
  // for guesses from many addresses and loose enough that nobody can hold the owner out with a trickle.
  const byPair = new Limiter(5, 5, ctx.now)
  const byEmail = new Limiter(20, 20, ctx.now)

  api.get('/info', (c) => c.json({
    data: {
      name: 'Liftjack',
      version: config.version,
      registration_open: registrationOpen(ctx),
      demo_mode: config.demoMode,
      custom_exercises: true,
      custom_exercise_photos: true,
      exercise_history: true,
      year_review: true,
      data_import: true,
      workout_client_id: true,
      log_client_id: true,
      onboarding: true,
      hide_sections: true,
      ...(config.inviteCode && { invite_required: true }),
      ...(consentRequired && { terms_url: config.termsUrl, privacy_url: config.privacyUrl }),
    },
  }))

  api.post('/auth/register', perAddress(), async (c) => {
    // The cheap refusals come first: hashing for anyone who asks would be free work for them.
    if (!registrationOpen(ctx)) throw new ApiError('REGISTRATION_CLOSED')
    const body = await bodyOf(c, REGISTER)
    if (!inviteAccepted(config.inviteCode, body.invite_code)) throw new ApiError('INVITE_CODE_INVALID')
    if (consentRequired && !body.consent) throw new ApiError('CONSENT_REQUIRED')
    if (passwordTooLong(body.password)) throw new ApiError('PASSWORD_TOO_LONG')
    const hash = await hashPassword(body.password)
    return c.json(answer(createUser(ctx, body.email, hash, consentRequired)), 201)
  })

  api.post('/auth/login', perAddress(), async (c) => {
    const body = await bodyOf(c, LOGIN)
    // Spent before the lookup, so an address with no account is limited like one that has one. A right
    // password gives it back. The demo's password is published and every visitor shares the account.
    const email = body.email.toLowerCase()
    const pair = `${addressOf(c.req)}|${email}`
    const limited = !(config.demoMode && isDemoEmail(email))
    if (limited) {
      byPair.spend(pair)
      try {
        byEmail.spend(email)
      } catch (err) {
        byPair.refund(pair)
        throw err
      }
    }
    const account = accountByEmail(ctx, body.email)
    if (!(await checkPassword(body.password, account?.passwordHash)) || !account) throw new ApiError('INVALID_CREDENTIALS')
    if (limited) {
      byPair.refund(pair)
      byEmail.refund(email)
    }
    return c.json(answer(account))
  })

  api.post('/auth/refresh', perAddress(), async (c) => {
    const { refresh_token } = await bodyOf(c, object({ refresh_token: text() }))
    const claims = readToken(ctx, refresh_token)
    const account = claims?.type === 'refresh' ? accountById(ctx, claims.user_id) : undefined
    if (!claims || !account) throw new ApiError('SESSION_INVALID')
    // A genuine token can be older than a password change that was to end it.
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
