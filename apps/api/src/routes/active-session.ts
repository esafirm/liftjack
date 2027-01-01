import type { App, Ctx } from '../context.ts'
import { activeSession, deleteActiveSession, saveActiveSession } from '../stores/active-session.ts'
import { object, text } from '../validate.ts'
import { boundBodyOf } from './user.ts'

/** The workout in progress, as the app wrote it. */
export function activeSessionRoutes(api: App, ctx: Ctx) {
  api.get('/active-session', (c) => c.json({ data: activeSession(ctx, c.get('uid')) }))

  api.put('/active-session', async (c) => {
    const { data } = await boundBodyOf(c, object({ data: text({ required: true }) }))
    saveActiveSession(ctx, c.get('uid'), data)
    return c.json({ data: { saved: true } })
  })

  api.delete('/active-session', (c) => {
    deleteActiveSession(ctx, c.get('uid'))
    return c.json({ data: { deleted: true } })
  })
}
