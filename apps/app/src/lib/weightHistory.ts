import type { WeightLog } from '@liftjack/shared'
import { client } from './liftjack'

// The most rows the server gives at once.
export const WEIGHT_PAGE = 1000

// Every weigh-in since `from` (all of them without it), newest first, page by page. A page that
// brings nothing new ends it too, and a row seen twice, as one was added meanwhile, counts once.
export async function weightHistory(from?: string): Promise<WeightLog[]> {
  const rows = new Map<number, WeightLog>()
  for (let offset = 0; ; offset += WEIGHT_PAGE) {
    const before = rows.size
    const page = (await client.weightAPI.list({ limit: WEIGHT_PAGE, offset, from })) ?? []
    for (const log of page) rows.set(log.id, log)
    if (page.length < WEIGHT_PAGE || rows.size === before) return [...rows.values()]
  }
}
