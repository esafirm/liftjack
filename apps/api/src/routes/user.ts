import type { Context } from 'hono'
import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { forgetGoogle, googleIdentity } from '../google.ts'
import { changeSettings, settingsOf } from '../stores/settings.ts'
import { accountById, deleteUser } from '../stores/users.ts'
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

export function userRoutes(api: App, ctx: Ctx) {
  api.get('/me', (c) => {
    const account = accountById(ctx, c.get('uid'))
    if (!account) throw new ApiError('ACCOUNT_NOT_FOUND')
    return c.json({ data: account.user })
  })

  // A token alone doesn't delete an account: the same person has to come back from Google first.
  api.delete('/me', (c) => {
    const account = accountById(ctx, c.get('uid'))
    if (!account) throw new ApiError('ACCOUNT_NOT_FOUND')
    if (!account.googleSub || googleIdentity(c, ctx)?.sub !== account.googleSub) throw new ApiError('GOOGLE_CONFIRM_REQUIRED')
    deleteUser(ctx, account.user.id)
    forgetGoogle(c)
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
