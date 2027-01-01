import type { App, Ctx } from '../context.ts'
import { yearReview } from '../stores/year-review.ts'
import { todayOf } from '../time.ts'

export function statsRoutes(api: App, ctx: Ctx) {
  api.get('/stats/year', (c) => {
    const uid = c.get('uid')
    const current = Number(todayOf(ctx, uid).slice(0, 4))
    const asked = c.req.query('year') ?? ''
    // A missing or odd year is this one, not an error.
    const year = /^\d{4}$/.test(asked) && Number(asked) >= 2000 && Number(asked) <= current + 1 ? Number(asked) : current
    return c.json({ data: yearReview(ctx, uid, year, c.req.query('locale')) })
  })
}
