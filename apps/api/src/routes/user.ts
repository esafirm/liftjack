import type { Context } from 'hono'
import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { checkPassword, hashPassword, passwordTooLong } from '../password.ts'
import { Limiter } from '../ratelimit.ts'
import { startSession } from '../stores/refresh.ts'
import { changeSettings, settingsOf } from '../stores/settings.ts'
import { accountById, changeEmail, changePassword, deleteUser, isDemoEmail, type Account } from '../stores/users.ts'
import { isZone } from '../time.ts'
import { bodyOf, bool, int, object, text, type Obj, type Value, type Violation } from '../validate.ts'

/** `bodyOf` for the two routes whose broken rules always were a 400, not a 422. */
export async function boundBodyOf<F extends Obj>(c: Context, schema: F, extra?: (v: Value<F>, out: Violation[]) => void): Promise<Value<F>> {
  try {
    return await bodyOf(c, schema, extra)
  } catch (err) {
    if (err instanceof ApiError && err.code === 'VALIDATION_FAILED') throw new ApiError('INVALID_FIELDS', err.params, { message: err.message })
    throw err
  }
}

const target = int({ optional: true, gte: 0 })
const SETTINGS = object({
  weight_unit: text({ optional: true, oneof: ['lbs', 'kg'] }),
  calorie_target: target, protein_target: target, carb_target: target, fat_target: target,
  timezone: text({ optional: true }), display_name: text({ optional: true }),
  hide_weight: bool({ optional: true }), hide_food: bool({ optional: true }), onboarded: bool({ optional: true }),
})
const MAX_DISPLAY_NAME = 60

const PASSWORD = object({ current_password: text({ required: true }), new_password: text({ required: true, min: 8 }) })
const EMAIL = object({ email: text({ required: true, email: true }), current_password: text({ required: true }) })
const DELETE = object({ current_password: text({ required: true }) })

export function userRoutes(api: App, ctx: Ctx) {
  // A stolen access token must not become a way to guess the password: 5 wrong ones at once, then one a minute.
  const guesses = new Limiter(1, 5, ctx.now)

  /** The caller, once their password is right. An access token alone doesn't change or delete an account. */
  async function reauthenticate(uid: number, password: string): Promise<Account> {
    const account = accountById(ctx, uid)
    if (!account) throw new ApiError('ACCOUNT_NOT_FOUND')
    // Before the password, which is published: one visitor could lock all others out.
    if (ctx.config.demoMode && isDemoEmail(account.user.email)) throw new ApiError('DEMO_ACCOUNT_PROTECTED')
    guesses.spend(String(uid))
    if (!(await checkPassword(password, account.passwordHash))) throw new ApiError('WRONG_CURRENT_PASSWORD')
    guesses.refund(String(uid))
    return account
  }

  api.get('/me', (c) => {
    const account = accountById(ctx, c.get('uid'))
    if (!account) throw new ApiError('ACCOUNT_NOT_FOUND')
    return c.json({ data: account.user })
  })

  api.put('/me/password', async (c) => {
    const body = await bodyOf(c, PASSWORD)
    const account = await reauthenticate(c.get('uid'), body.current_password)
    // It would sign every other device out for a change that never happened.
    if (body.current_password === body.new_password) throw new ApiError('PASSWORD_UNCHANGED')
    if (passwordTooLong(body.new_password)) throw new ApiError('PASSWORD_TOO_LONG')
    const hash = await hashPassword(body.new_password)
    // This device gets new tokens, the others are signed out.
    return c.json({ data: startSession(ctx, changePassword(ctx, account.user.id, account.passwordHash, hash)) })
  })

  api.put('/me/email', async (c) => {
    const body = await bodyOf(c, EMAIL)
    let account = await reauthenticate(c.get('uid'), body.current_password)
    if (body.email !== account.user.email) account = changeEmail(ctx, account.user.id, account.passwordHash, body.email)
    return c.json({ data: { ...startSession(ctx, account), user: account.user } })
  })

  api.delete('/me', async (c) => {
    const body = await bodyOf(c, DELETE)
    const account = await reauthenticate(c.get('uid'), body.current_password)
    deleteUser(ctx, account.user.id)
    return c.json({ data: { deleted: true } })
  })

  api.get('/settings', (c) => c.json({ data: settingsOf(ctx, c.get('uid')) }))

  api.put('/settings', async (c) => {
    const body = await boundBodyOf(c, SETTINGS, (v, out) => {
      if (v.display_name === undefined) return
      // Trimmed before it is measured. Only spaces is the empty name, which clears it.
      v.display_name = v.display_name.trim()
      if (/\p{Cc}/u.test(v.display_name)) throw new ApiError('DISPLAY_NAME_CONTROL_CHARS')
      if ([...v.display_name].length > MAX_DISPLAY_NAME) out.push({ code: 'TOO_LONG', params: { field: 'display_name', max: MAX_DISPLAY_NAME } })
    })
    if (body.timezone !== undefined) {
      // '' reads as UTC elsewhere, so storing it would quietly move every day of the account.
      if (!body.timezone) throw new ApiError('TIMEZONE_EMPTY')
      if (!isZone(body.timezone)) throw new ApiError('UNKNOWN_TIMEZONE', { timezone: body.timezone })
    }
    return c.json({ data: changeSettings(ctx, c.get('uid'), body) })
  })
}
