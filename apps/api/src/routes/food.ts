import type { Context } from 'hono'
import type { App, AppEnv, Ctx } from '../context.ts'
import { ApiError, type CodeId } from '../errors.ts'
import { decimal, lookupBarcode, searchFood } from '../openfoodfacts.ts'
import { createFood, dailyStats, deleteFood, foodHistory, getFood, listFood, listSavedFoods, saveFood, unsaveFood, updateFood, type FoodLogInput } from '../stores/food.ts'
import { startOf } from '../stores/workouts.ts'
import { daysAgo, fromSql, resolveDay, resolveQueryDay, toSql } from '../time.ts'
import { bodyOf, idOf, number, object, parse, text, type Field, type Obj, type Value } from '../validate.ts'

const amount = number({ gte: 0 })
const savedFood = object({
  name: text({ required: true }), brand: text(), calories: amount, protein: amount, carbs: amount, fat: amount, fiber: amount,
  serving_size: text(), serving_quantity: amount, serving_unit: text({ omitempty: true, oneof: ['g', 'ml'] }), barcode: text(),
})
const foodLog = object({
  name: text({ required: true }), brand: text(), meal: text({ required: true, oneof: ['breakfast', 'lunch', 'dinner', 'snacks'] }),
  calories: amount, protein: amount, carbs: amount, fat: amount, fiber: amount,
  // A hundred servings of a food held per 100 g is ten kilos of it: more is a slip of the finger.
  servings: number({ gte: 0, lte: 100 }),
  serving_size: text(), serving_quantity: amount, serving_unit: text({ omitempty: true, oneof: ['g', 'ml'] }), barcode: text(), image_url: text(),
  logged_at: text(), logged_on: text(), client_id: text(),
})
const CLIENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** In the order the form lists them. Lengths are in bytes, which is what the columns were sized by. */
const LIMITS: [field: string, max: number, code: CodeId][] = [
  ['name', 200, 'FOOD_NAME_TOO_LONG'], ['brand', 200, 'FOOD_BRAND_TOO_LONG'], ['serving_size', 100, 'SERVING_SIZE_TOO_LONG'],
  ['barcode', 50, 'BARCODE_TOO_LONG'], ['image_url', 500, 'IMAGE_URL_TOO_LONG'],
]

/** The schema with the types of its fields but none of their rules. */
const bare = <F extends Obj>(schema: F) =>
  object(Object.fromEntries(Object.entries(schema.fields).map(([k, f]) => [k, { kind: f.kind } as Field])))

/**
 * A food of a request. Before the rules are checked, name and brand are trimmed (" " is no name, and
 * the star of a favourite finds it by both), and every number is rounded to 6 decimals. So what a
 * float adds is dropped rather than refused: 100.00000000000001 servings are 100, -1e-17 g is 0. A
 * value really past its limit still fails.
 */
async function foodOf<F extends Obj>(c: Context<AppEnv>, schema: F): Promise<Value<F>> {
  const given = Object.entries(await bodyOf(c, bare(schema))).map(([field, v]): [string, unknown] => {
    if (typeof v === 'number') {
      // JSON can write 1e999, which reads as Infinity.
      if (!Number.isFinite(v)) throw new ApiError('NOT_A_NUMBER', { field })
      return [field, decimal(v)]
    }
    return [field, field === 'name' || field === 'brand' ? String(v).trim() : v]
  })
  const food = Object.fromEntries(given) as Record<string, unknown>
  // As on the old server, a date that can't be read is told before the fields are.
  if (food.logged_at) startOf(String(food.logged_at))
  const value = parse(schema, food)
  for (const [field, max, code] of LIMITS) {
    if (Buffer.byteLength(String(food[field] ?? '')) > max) throw new ApiError(code, { max })
  }
  return value
}

export function foodRoutes(api: App, ctx: Ctx) {
  const entryOf = (uid: number, f: Value<typeof foodLog>): FoodLogInput => {
    const logged_at = startOf(f.logged_at || undefined) ?? toSql(ctx.now())
    return { ...f, servings: f.servings || 1, logged_at, logged_on: resolveDay(ctx, uid, f.logged_on, fromSql(logged_at)) }
  }

  api.get('/food', (c) => {
    const uid = c.get('uid')
    return c.json({ data: listFood(ctx, uid, resolveQueryDay(ctx, uid, c.req.query('date'))) })
  })
  api.post('/food', async (c) => {
    const uid = c.get('uid')
    const f = await foodOf(c, foodLog)
    if (f.client_id && !CLIENT_ID.test(f.client_id)) throw new ApiError('INVALID_CLIENT_ID')
    const { entry, created } = createFood(ctx, uid, entryOf(uid, f))
    return c.json({ data: entry }, created ? 201 : 200)
  })

  // The named paths go before /food/:id.
  api.get('/food/stats', (c) => {
    const uid = c.get('uid')
    return c.json({ data: dailyStats(ctx, uid, resolveQueryDay(ctx, uid, c.req.query('date'))) })
  })
  api.get('/food/history', (c) => {
    const uid = c.get('uid')
    return c.json({ data: foodHistory(ctx, uid, daysAgo(ctx, uid, countOf(c, 'days', 30, 365))) })
  })
  api.get('/food/search', async (c) => {
    const q = c.req.query('q')?.trim()
    if (!q) throw new ApiError('SEARCH_TERM_REQUIRED')
    return c.json({ data: await searchFood(ctx, q, languageOf(c), countOf(c, 'limit', 20, 50)) })
  })
  api.get('/food/barcode/:code', async (c) => {
    const code = c.req.param('code')
    if (!/^\d{6,14}$/.test(code)) throw new ApiError('INVALID_BARCODE')
    return c.json({ data: await lookupBarcode(ctx, code, languageOf(c)) })
  })
  api.get('/food/saved', (c) => c.json({ data: listSavedFoods(ctx, c.get('uid')) }))
  api.post('/food/saved', async (c) => {
    const { food, created } = saveFood(ctx, c.get('uid'), await foodOf(c, savedFood))
    return c.json({ data: food }, created ? 201 : 200)
  })
  api.delete('/food/saved/:id', (c) => {
    unsaveFood(ctx, c.get('uid'), idOf(c))
    return c.json({ data: { deleted: true } })
  })

  api.get('/food/:id', (c) => c.json({ data: getFood(ctx, c.get('uid'), idOf(c)) }))
  api.patch('/food/:id', async (c) => {
    const uid = c.get('uid')
    const id = idOf(c)
    const f = await foodOf(c, foodLog)
    return c.json({ data: updateFood(ctx, uid, id, entryOf(uid, f)) })
  })
  api.delete('/food/:id', (c) => {
    deleteFood(ctx, c.get('uid'), idOf(c))
    return c.json({ data: { deleted: true } })
  })
}

/** A count of the query, or the default when it is missing, malformed or out of range. */
function countOf(c: Context<AppEnv>, name: string, otherwise: number, max: number): number {
  const raw = c.req.query(name) ?? ''
  const n = /^\+?\d+$/.test(raw) ? Number(raw) : 0
  return n > 0 && n <= max ? n : otherwise
}

/** The language of `locale` ("pt" of "pt-BR"), by which the food database keys its names. English without one. */
function languageOf(c: Context<AppEnv>): string {
  const locale = (c.req.query('locale') ?? '').trim()
  return locale.length <= 35 && /^[a-z]{2,8}(-[a-z0-9]+)*$/i.test(locale) ? locale.split('-')[0]!.toLowerCase() : 'en'
}
