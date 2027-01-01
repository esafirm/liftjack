import type { App, Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { exportCsv, exportJson, exportName, snapshot } from '../stores/export.ts'

const FORMATS = { json: ['application/json', exportJson], csv: ['text/csv', exportCsv] } as const

export function exportRoutes(api: App, ctx: Ctx) {
  /** The user's own data as a download: json is the whole account, csv the workouts. */
  api.get('/export', (c) => {
    const uid = c.get('uid')
    const format = c.req.query('format') ?? 'json'
    if (format !== 'json' && format !== 'csv') throw new ApiError('INVALID_EXPORT_FORMAT')
    const [type, write] = FORMATS[format]
    return c.body(snapshot(write(ctx, uid)), 200, {
      'Content-Type': `${type}; charset=utf-8`,
      'Content-Disposition': `attachment; filename="${exportName(ctx, uid, format)}"`,
      'Cache-Control': 'no-store',
    })
  })
}
