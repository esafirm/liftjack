import type { Ctx } from './context.ts'
import { ApiError, type CodeId } from './errors.ts'

/** The food database, asked for a search or a barcode. Nothing is cached: an answer depends on the language. */

const TIMEOUT_MS = 5000
const MAX_BYTES = 4 << 20
const USER_AGENT = 'nutrition-tracker/1.0'

/** Drops the noise of floats: 80.25 x 1.1 is 88.275, not 88.27500000000001. */
export const decimal = (n: number) => (Math.abs(n) < 1e9 ? Math.round(n * 1e6) / 1e6 : n)

export type FoodResult = {
  name: string
  brand?: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  serving_size: string
  /** The serving as a number of `serving_unit`. Left out when nobody knows it: the app then counts servings. */
  serving_quantity?: number
  serving_unit: 'g' | 'ml'
  barcode?: string
  image_url?: string
  source: 'off'
}

type Product = Record<string, unknown>

const textOf = (v: unknown) => (typeof v === 'string' ? v : '')
/** A number, also one written as text. Anything else is 0, as a field that is missing. */
function amount(v: unknown): number {
  const n = typeof v === 'string' && v.trim() ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, decimal(n)) : 0
}

/**
 * ml when the label says a volume, else g. Read off the label and not off serving_quantity_unit,
 * which says ml for every cup, also for "1/4 cup (7 g)". The pack's unit counts only without a label.
 */
export function servingUnit(label: string, packUnit: string): 'g' | 'ml' {
  if (/(^|[^a-z])(ml|cl|dl|l|litres?|liters?)([^a-z]|$)/i.test(label)) return 'ml'
  return !label.trim() && packUnit.trim().toLowerCase() === 'ml' ? 'ml' : 'g'
}

/** The user's language, then English, then the packaging's own. */
const nameOf = (p: Product, lang: string) =>
  [p[`product_name_${lang}`], p.product_name_en, p.product_name].map((n) => textOf(n).trim()).find(Boolean) ?? ''

/** A product as the app shows it. Undefined when it has no name. */
export function toResult(product: unknown, lang: string): FoodResult | undefined {
  if (typeof product !== 'object' || product === null) return
  const p = product as Product
  const name = nameOf(p, lang)
  if (!name) return
  const nutriments = (p.nutriments ?? {}) as Record<string, unknown>
  const label = textOf(p.serving_size)
  const unit = servingUnit(label, textOf(p.product_quantity_unit))
  // The figures and the label must be of the same amount.
  const perServing = amount(nutriments['energy-kcal_serving']) > 0 && label.trim() !== ''
  const of = (nutrient: string) => amount(nutriments[`${nutrient}_${perServing ? 'serving' : '100g'}`])
  const brand = Array.isArray(p.brands) ? p.brands.filter((b) => typeof b === 'string').join(', ') : textOf(p.brands)
  const quantity = perServing ? amount(p.serving_quantity) : 100
  const barcode = textOf(p.code)
  const image = textOf(p.image_url)
  return {
    name,
    ...(brand ? { brand } : {}),
    calories: of('energy-kcal'), protein: of('proteins'), carbs: of('carbohydrates'), fat: of('fat'), fiber: of('fiber'),
    // The figures of a liquid are per 100 ml, although the keys say 100g.
    serving_size: perServing ? label : `100 ${unit}`,
    ...(quantity ? { serving_quantity: quantity } : {}),
    serving_unit: unit,
    ...(barcode ? { barcode } : {}),
    ...(image.startsWith('https://') ? { image_url: image } : {}),
    source: 'off',
  }
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let out = ''
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return out + decoder.decode()
    size += value.byteLength
    if (size > MAX_BYTES) {
      await reader.cancel()
      throw new ApiError('INTERNAL_ERROR')
    }
    out += decoder.decode(value, { stream: true })
  }
}

/** Gets JSON from the food database, or throws the code a client words. `unavailable` is for its own failures. */
async function ask(ctx: Ctx, url: string, unavailable: CodeId): Promise<{ status: number; body: unknown }> {
  const abort = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new ApiError('FOOD_DATABASE_TIMEOUT'))
      abort.abort()
    }, TIMEOUT_MS)
  })
  const answer = async () => {
    const res = await ctx.fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: abort.signal })
    return { status: res.status, text: await readCapped(res) }
  }
  let got: Awaited<ReturnType<typeof answer>>
  try {
    got = await Promise.race([answer(), late])
  } catch (err) {
    throw err instanceof ApiError ? err : new ApiError('FOOD_DATABASE_UNREACHABLE')
  } finally {
    clearTimeout(timer)
  }
  if (got.status === 429) throw new ApiError('RATE_LIMITED', {}, { headers: { 'Retry-After': '60' } })
  if (got.status >= 500) throw new ApiError(unavailable)
  try {
    return { status: got.status, body: JSON.parse(got.text) }
  } catch {
    // Not an answer of the database: a block page, a redirect's text.
    throw new ApiError(got.status === 200 ? 'INTERNAL_ERROR' : unavailable)
  }
}

export async function searchFood(ctx: Ctx, q: string, lang: string, limit: number): Promise<FoodResult[]> {
  const own = lang === 'en' ? '' : `,product_name_${lang}`
  const { status, body } = await ask(
    ctx,
    `https://search.openfoodfacts.org/search?${new URLSearchParams({ q })}&langs=${lang === 'en' ? 'en' : `${lang},en`}&page_size=${limit}&page=1` +
      `&fields=code,product_name,product_name_en${own},brands,nutriments,serving_size,image_url`,
    'FOOD_SEARCH_UNAVAILABLE',
  )
  if (status !== 200) throw new ApiError('FOOD_SEARCH_UNAVAILABLE')
  // The older search called them products.
  const { hits, products } = (body ?? {}) as { hits?: unknown; products?: unknown }
  const found = Array.isArray(hits) && hits.length ? hits : Array.isArray(products) ? products : []
  return found.flatMap((p) => toResult(p, lang) ?? [])
}

/** The product in full, with every language: the name is picked afterwards. */
export async function lookupBarcode(ctx: Ctx, code: string, lang: string): Promise<FoodResult> {
  const { body } = await ask(ctx, `https://world.openfoodfacts.org/api/v3/product/${code}.json`, 'BARCODE_LOOKUP_UNAVAILABLE')
  const { status, product } = (body ?? {}) as { status?: unknown; product?: unknown }
  const found = textOf(status).startsWith('success') ? toResult(product, lang) : undefined
  if (!found) throw new ApiError('PRODUCT_NOT_FOUND')
  return found
}
