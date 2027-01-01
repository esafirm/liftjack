import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { changeWeight, deleteWeight, logWeight, weightLog, weightLogs, weightStats, type WeightInput } from '../stores/weight.ts'
import { parseInstant, resolveDay, resolveQueryDay, toSql } from '../time.ts'
import { bodyOf, idOf, number, object, text, type Value } from '../validate.ts'

const BODY = object({
  weight: number({ required: true, gt: 0, lte: 2000 }), notes: text(), logged_at: text(), logged_on: text(), client_id: text(),
  on_conflict: text({ omitempty: true, oneof: ['ask'] }),
})
const CLIENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export function weightRoutes(api: App, ctx: Ctx) {
  const inputOf = (uid: number, body: Value<typeof BODY>): WeightInput => {
    const at = body.logged_at ? parseInstant(body.logged_at) : ctx.now()
    if (!at) throw new ApiError('BODY_UNREADABLE')
    return { weight: body.weight, notes: body.notes, loggedAt: toSql(at), day: resolveDay(ctx, uid, body.logged_on, at) }
  }

  // At most 1000 entries a call (90 unless `limit` says), or with range=all everything between `from` and `to`.
  api.get('/weight', (c) => {
    const uid = c.get('uid')
    const whole = (name: string) => (/^\d+$/.test(c.req.query(name) ?? '') ? Number(c.req.query(name)) : -1)
    const from = c.req.query('from')
    const to = c.req.query('to')
    const days = {
      from: from ? resolveQueryDay(ctx, uid, from, 'INVALID_FROM_DATE') : undefined,
      to: to ? resolveQueryDay(ctx, uid, to, 'INVALID_TO_DATE') : undefined,
    }
    if (c.req.query('range') === 'all') return c.json({ data: weightLogs(ctx, uid, days) })
    const limit = whole('limit')
    const offset = whole('offset')
    return c.json({
      data: weightLogs(ctx, uid, {
        ...days, limit: limit > 0 && limit <= 1000 ? limit : 90, offset: Number.isSafeInteger(offset) ? Math.max(0, offset) : 0,
      }),
    })
  })

  api.post('/weight', async (c) => {
    const uid = c.get('uid')
    const body = await bodyOf(c, BODY)
    if (body.client_id && !CLIENT_ID.test(body.client_id)) throw new ApiError('INVALID_CLIENT_ID')
    const { log, created } = logWeight(ctx, uid, inputOf(uid, body), body.client_id, body.on_conflict === 'ask')
    return c.json({ data: log }, created ? 201 : 200)
  })

  api.get('/weight/stats', (c) => c.json({ data: weightStats(ctx, c.get('uid')) }))
  api.get('/weight/:id', (c) => c.json({ data: weightLog(ctx, c.get('uid'), idOf(c)) }))

  api.patch('/weight/:id', async (c) => {
    const uid = c.get('uid')
    const id = idOf(c)
    const body = await bodyOf(c, BODY)
    return c.json({ data: changeWeight(ctx, uid, id, inputOf(uid, body)) })
  })

  api.delete('/weight/:id', (c) => {
    deleteWeight(ctx, c.get('uid'), idOf(c))
    return c.json({ data: { deleted: true } })
  })
}
