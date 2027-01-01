import { afterEach, expect, test, vi } from 'vitest'
import { servingUnit, toResult } from '../src/openfoodfacts.ts'
import { server } from './server.ts'

const ID = '5b1f7d0a-2f6e-4c1b-9a47-0c3e8d6b1a11'
const oats = { name: 'Oats', meal: 'breakfast', calories: 150, logged_on: '2026-12-01' }
afterEach(() => vi.useRealTimers())

test('an entry is logged, read, replaced and deleted', async () => {
  const u = await server().user()
  const full = {
    ...oats, name: '  Oats ', brand: ' Quaker ', protein: 5, carbs: 27, fat: 3, fiber: 4, servings: 1.5, serving_size: '40 g', serving_quantity: 40, serving_unit: 'g',
    barcode: '0123456', image_url: 'https://x.co/a.jpg', logged_at: '2026-12-01T09:30:00.5+02:00', client_id: ID,
  }
  const made = await u.post('/food', full)
  expect(made.status).toBe(201)
  expect(made.data).toEqual({ ...full, id: made.data.id, user_id: u.id, name: 'Oats', brand: 'Quaker', logged_at: '2026-12-01T07:30:00Z', created_at: '2026-12-16T12:00:00Z' })
  expect((await u.get(`/food/${made.data.id}`)).data).toEqual(made.data)

  // A replace: what is left out goes back to its default. The client_id stays, and a bad one is not looked at.
  const edited = await u.patch(`/food/${made.data.id}`, { name: 'Porridge', meal: 'snacks', client_id: 'junk' })
  expect(edited.data).toEqual({
    id: made.data.id, user_id: u.id, name: 'Porridge', brand: '', meal: 'snacks', calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, servings: 1, serving_size: '',
    serving_quantity: 0, serving_unit: '', logged_at: '2026-12-16T12:00:00Z', logged_on: '2026-12-16', created_at: '2026-12-16T12:00:00Z', client_id: ID,
  })
  expect((await u.delete(`/food/${made.data.id}`)).data).toEqual({ deleted: true })
  expect((await u.delete(`/food/${made.data.id}`)).body.code).toBe('ENTRY_NOT_FOUND')
})

test("another user's entry answers like a missing one", async () => {
  const s = server()
  const a = await s.user(), b = await s.user()
  const { data } = await a.post('/food', oats)
  const star = (await a.post('/food/saved', { name: 'Oats' })).data
  for (const res of [await b.get(`/food/${data.id}`), await b.patch(`/food/${data.id}`, oats), await b.delete(`/food/${data.id}`), await b.get('/food/999')]) {
    expect([res.status, res.body.code]).toEqual([404, 'ENTRY_NOT_FOUND'])
  }
  const gone = await b.delete(`/food/saved/${star.id}`)
  expect([gone.status, gone.body.code]).toEqual([404, 'SAVED_FOOD_NOT_FOUND'])
  expect([(await b.get('/food?date=2026-12-01')).data, (await b.get('/food/saved')).data, (await b.get('/food/history')).data]).toEqual([[], [], []])
  expect((await b.get('/food/stats?date=2026-12-01')).data.total_calories).toBe(0)
  expect((await a.get('/food?date=2026-12-01')).data).toEqual([data])
  expect((await a.get('/food/abc')).body.code).toBe('INVALID_ID')
})

test('a save sent twice makes one entry, and none once it was deleted', async () => {
  const s = server()
  const u = await s.user(), other = await s.user()
  const first = await u.post('/food', { ...oats, client_id: ID })
  const again = await u.post('/food', { ...oats, calories: 999, client_id: ID })
  expect([first.status, again.status, again.data]).toEqual([201, 200, first.data])
  expect((await other.post('/food', { ...oats, client_id: ID })).status).toBe(201)
  await u.delete(`/food/${first.data.id}`)
  const late = await u.post('/food', { ...oats, client_id: ID })
  expect([late.status, late.body.code]).toEqual([410, 'ENTRY_DELETED'])
  const bad = await u.post('/food', { ...oats, client_id: ID.toUpperCase() })
  expect([bad.status, bad.body.code]).toEqual([422, 'INVALID_CLIENT_ID'])
  // Without an id every save is an entry of its own.
  await u.post('/food', oats)
  await u.post('/food', oats)
  expect((await u.get('/food?date=2026-12-01')).data).toHaveLength(2)
})

test('float noise is rounded away, a value past its limit is refused', async () => {
  const u = await server().user()
  const noisy = { ...oats, calories: 80.15 * 1.1, protein: 0.1 + 0.2, carbs: -1e-17, fat: 1 / 3, servings: 100.00000000000001, serving_quantity: 33.333333333333336 }
  expect(noisy.calories).not.toBe(88.165)
  const { data } = await u.post('/food', noisy)
  expect(data).toMatchObject({ calories: 88.165, protein: 0.3, carbs: 0, fat: 0.333333, servings: 100, serving_quantity: 33.333333 })
  for (let i = 0; i < 2; i++) await u.post('/food', { ...oats, calories: 0.1, protein: 0.1, servings: 0 })
  expect((await u.get('/food/stats?date=2026-12-01')).data).toMatchObject({ total_calories: 88.365, total_protein: 0.5 })
  expect((await u.get('/food/history')).data).toEqual([{ date: '2026-12-01', calories: 88.365, protein: 0.5, carbs: 0, fat: 0.333333 }])

  const refused = await u.post('/food', { ...oats, name: ' ', meal: 'brunch', fat: -0.01, servings: 100.01, serving_unit: 'oz' })
  expect(refused.status).toBe(422)
  expect(refused.body.params.violations.map((v: any) => [v.code, v.params.field])).toEqual([
    ['REQUIRED', 'name'], ['NOT_AN_OPTION', 'meal'], ['BELOW_MINIMUM', 'fat'], ['ABOVE_MAXIMUM', 'servings'], ['NOT_AN_OPTION', 'serving_unit'],
  ])
  const infinite = await u.post('/food', '{"name":"x","meal":"lunch","calories":1e999}')
  expect([infinite.status, infinite.body.code]).toEqual([400, 'NOT_A_NUMBER'])
})

test.each([['name', 200, 'FOOD_NAME_TOO_LONG'], ['brand', 200, 'FOOD_BRAND_TOO_LONG'], ['serving_size', 100, 'SERVING_SIZE_TOO_LONG'], ['barcode', 50, 'BARCODE_TOO_LONG'], ['image_url', 500, 'IMAGE_URL_TOO_LONG']])(
  'a %s over %i is refused', async (field, max, code) => {
    const u = await server().user()
    const res = await u.post('/food', { ...oats, [field]: '1'.repeat(max + 1) })
    expect([res.status, res.body.code, res.body.params]).toEqual([400, code, { max }])
    expect((await u.post('/food', { ...oats, [field]: '1'.repeat(max) })).status).toBe(201)
  })

test('a date that is none is refused', async () => {
  const u = await server().user()
  expect((await u.post('/food', { ...oats, logged_on: '2026-02-30' })).body.code).toBe('INVALID_LOGGED_ON')
  expect((await u.post('/food', { ...oats, logged_at: 'yesterday' })).status).toBe(400)
  expect((await u.get('/food?date=01-02-2026')).body.code).toBe('INVALID_DATE')
  expect((await u.get('/food/stats?date=x')).body.code).toBe('INVALID_DATE')
})

test('an entry stays on the day it was filed under', async () => {
  const s = server({ now: '2026-12-16T03:00:00Z' })
  const u = await s.user()
  const zone = (z: string) => s.ctx.db.run('UPDATE user_settings SET timezone = ? WHERE user_id = ?', z, u.id)
  zone('America/New_York')
  // 3:00 UTC is still the evening before in New York.
  const { data } = await u.post('/food', { name: 'Late', meal: 'dinner' })
  expect(data.logged_on).toBe('2026-12-15')
  expect((await u.get('/food')).data).toEqual([data])
  expect((await u.get('/food/stats')).data.date).toBe('2026-12-15')
  zone('Asia/Tokyo')
  expect((await u.get('/food')).data).toEqual([])
  expect((await u.get('/food?date=2026-12-15')).data).toEqual([data])
})

test('the list is in the order of the day, and the history has each day of its window', async () => {
  const u = await server().user()
  const add = (logged_on: string, calories: number, logged_at?: string) => u.post('/food', { ...oats, logged_on, calories, logged_at })
  await add('2026-12-16', 1, '2026-12-16T10:00:00Z')
  await add('2026-12-16', 2, '2026-12-16T08:00:00Z')
  await add('2026-12-06', 4)
  await add('2026-11-16', 8)
  await add('2026-11-15', 16)
  expect((await u.get('/food')).data.map((f: any) => f.calories)).toEqual([2, 1])
  const sums = async (q: string) => (await u.get(`/food/history${q}`)).data.map((p: any) => [p.date, p.calories])
  expect(await sums('')).toEqual([['2026-11-16', 8], ['2026-12-06', 4], ['2026-12-16', 3]])
  expect(await sums('?days=10')).toEqual([['2026-12-06', 4], ['2026-12-16', 3]])
  expect((await sums('?days=366')).length).toBe(3)
})

test('stats count the workouts of that day where they happened', async () => {
  const s = server()
  const u = await s.user(), other = await s.user()
  const add = (uid: number, at: string, offset: number | null) =>
    s.ctx.db.run("INSERT INTO workouts (user_id, name, started_at, tz_offset_minutes) VALUES (?, 'W', ?, ?)", uid, at, offset)
  add(u.id, '2026-12-02 03:00:00', -300)
  add(u.id, '2026-11-30 11:00:00', 840)
  add(u.id, '2026-12-01 23:59:59', null)
  add(u.id, '2026-12-01 23:00:00', 120)
  add(other.id, '2026-12-01 12:00:00', 0)
  await u.post('/food', { ...oats, protein: 1, carbs: 2, fat: 3, fiber: 4 })
  expect((await u.get('/food/stats?date=2026-12-01')).data).toEqual({
    date: '2026-12-01', total_calories: 150, total_protein: 1, total_carbs: 2, total_fat: 3, total_fiber: 4, workout_count: 3,
  })
})

test('a food is starred once per name and brand', async () => {
  const u = await server().user()
  const first = await u.post('/food/saved', { name: ' Oats ', brand: 'Quaker', calories: 1.1 * 3, serving_quantity: 40, serving_unit: 'g' })
  expect([first.status, first.data]).toEqual([201, {
    id: first.data.id, user_id: u.id, name: 'Oats', brand: 'Quaker', calories: 3.3, protein: 0, carbs: 0, fat: 0, fiber: 0, serving_size: '', serving_quantity: 40,
    serving_unit: 'g', created_at: '2026-12-16T12:00:00Z',
  }])
  const again = await u.post('/food/saved', { name: 'Oats', brand: 'Quaker ', calories: 9 })
  expect([again.status, again.data]).toEqual([200, first.data])
  expect((await u.post('/food/saved', { name: 'Oats' })).status).toBe(201)
  await u.post('/food/saved', { name: 'Apple' })
  expect((await u.get('/food/saved')).data.map((f: any) => f.name + f.brand)).toEqual(['Apple', 'Oats', 'OatsQuaker'])
  expect((await u.post('/food/saved', { name: '  ' })).status).toBe(422)
  expect((await u.post('/food/saved', { name: 'x'.repeat(201) })).body.code).toBe('FOOD_NAME_TOO_LONG')
  expect((await u.delete(`/food/saved/${first.data.id}`)).data).toEqual({ deleted: true })
  expect((await u.get('/food/saved')).data).toHaveLength(2)
})

/** A user of a server whose food database answers with `answer`, and what it was asked. */
async function asking(answer: unknown, status = 200) {
  const asked: { url: string; agent: string | null }[] = []
  const s = server({ fetch: (async (url: string, init: RequestInit) => {
    asked.push({ url, agent: new Headers(init.headers).get('User-Agent') })
    if (answer instanceof Error) throw answer
    return new Response(typeof answer === 'string' ? answer : JSON.stringify(answer), { status })
  }) as typeof fetch })
  return { u: await s.user(), asked }
}

test('search asks in the language of the reader and leaves out products without a name', async () => {
  const { u, asked } = await asking({ hits: [
    { product_name: 'Main', product_name_en: 'En', product_name_es: 'Es' }, { product_name: 'Main', product_name_en: 'En', product_name_es: ' ' }, { product_name: 'Main' },
    { product_name: '', product_name_en: null }, null,
  ] })
  const tail = '&page_size=20&page=1&fields=code,product_name,product_name_en'
  const rest = ',brands,nutriments,serving_size,image_url'
  expect((await u.get('/food/search?q=pan%20%26%20leche&locale=es-MX')).data.map((r: any) => r.name)).toEqual(['Es', 'En', 'Main'])
  await u.get('/food/search?q=milk&limit=5')
  await u.get('/food/search?q=milk&limit=51&locale=../x')
  expect(asked.map((a) => a.url)).toEqual([
    `https://search.openfoodfacts.org/search?q=pan+%26+leche&langs=es,en${tail},product_name_es${rest}`,
    `https://search.openfoodfacts.org/search?q=milk&langs=en${tail.replace('20', '5')}${rest}`,
    `https://search.openfoodfacts.org/search?q=milk&langs=en${tail}${rest}`,
  ])
  // Nothing in it says who runs the server.
  expect(asked[0]!.agent).toBe('nutrition-tracker/1.0')
})

test('a barcode gives the product in the language of the reader', async () => {
  const product = { code: '3017620406003', product_name: 'Nutella pate', product_name_es: 'Nutella crema', serving_size: '15 g', serving_quantity: '15', brands: 'Ferrero', nutriments: { 'energy-kcal_serving': 80, 'energy-kcal_100g': 539 } }
  const { u, asked } = await asking({ status: 'success_with_warnings', product })
  expect((await u.get('/food/barcode/3017620406003?locale=es')).data).toEqual({
    name: 'Nutella crema', brand: 'Ferrero', calories: 80, protein: 0, carbs: 0, fat: 0, fiber: 0, serving_size: '15 g', serving_quantity: 15, serving_unit: 'g',
    barcode: '3017620406003', source: 'off',
  })
  expect(asked[0]!.url).toBe('https://world.openfoodfacts.org/api/v3/product/3017620406003.json')
  for (const code of ['abc', '12345', '123456789012345', '..%2Fetc']) expect((await u.get(`/food/barcode/${code}`)).body.code).toBe('INVALID_BARCODE')
  expect(asked).toHaveLength(1)
})

test.each([
  ['an unknown product', { status: 'failure', product: {} }, 404, undefined, [404, 'PRODUCT_NOT_FOUND']],
  ['a product without a name', { status: 'success', product: { code: '1' } }, 200, undefined, [404, 'PRODUCT_NOT_FOUND']],
  ['too many calls', '', 429, [429, 'RATE_LIMITED'], [429, 'RATE_LIMITED']],
  ['its own failure', 'oops', 502, [503, 'FOOD_SEARCH_UNAVAILABLE'], [503, 'BARCODE_LOOKUP_UNAVAILABLE']],
  ['a refusal', 'no', 403, [503, 'FOOD_SEARCH_UNAVAILABLE'], [503, 'BARCODE_LOOKUP_UNAVAILABLE']],
  ['no connection', new TypeError('fetch failed'), 0, [503, 'FOOD_DATABASE_UNREACHABLE'], [503, 'FOOD_DATABASE_UNREACHABLE']],
  ['no JSON', '<html>', 200, [500, 'INTERNAL_ERROR'], [500, 'INTERNAL_ERROR']],
  ['more than 4 MB', `{"hits":["${'x'.repeat(4 << 20)}"]}`, 200, [500, 'INTERNAL_ERROR'], [500, 'INTERNAL_ERROR']],
])('the food database answers with %s', async (_, answer, status, search, barcode) => {
  const { u } = await asking(answer, status)
  const found = await u.get('/food/search?q=milk'), looked = await u.get('/food/barcode/012345678901')
  if (search) expect([found.status, found.body.code]).toEqual(search)
  expect([looked.status, looked.body.code]).toEqual(barcode)
  if (status === 429) expect(looked.headers.get('Retry-After')).toBe('60')
  if (looked.status === 503) expect(looked.headers.get('Retry-After')).toBe('2')
})

test('a food database that does not answer in five seconds is given up on, also halfway', async () => {
  for (const answer of [() => new Promise<Response>(() => {}), async () => new Response(new ReadableStream({ start: (c) => c.enqueue(new TextEncoder().encode('{"hi')) }))]) {
    let signal: AbortSignal | undefined
    const s = server({ fetch: ((_: string, init: RequestInit) => {
      signal = init.signal!
      return answer()
    }) as typeof fetch })
    const u = await s.user()
    vi.useFakeTimers()
    const asked = u.get('/food/search?q=milk')
    await vi.advanceTimersByTimeAsync(4900)
    expect(signal!.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    const res = await asked
    vi.useRealTimers()
    expect([res.status, res.body.code, signal!.aborted]).toEqual([503, 'FOOD_DATABASE_TIMEOUT', true])
  }
})

test('a search needs a term', async () => {
  const u = await server().user()
  expect((await u.get('/food/search?q=%20')).body.code).toBe('SEARCH_TERM_REQUIRED')
})

test('the figures of a product and its label are of the same amount', () => {
  const of = (p: object) => toResult({ product_name: 'P', ...p }, 'en')
  const nutriments = { 'energy-kcal_100g': 800, fat_100g: 93.33333333333333, 'energy-kcal_serving': 120, fat_serving: '14' }
  expect(of({ serving_size: '1 Tbsp (15 ml)', serving_quantity: 15, nutriments })).toMatchObject({ calories: 120, fat: 14, serving_size: '1 Tbsp (15 ml)', serving_quantity: 15, serving_unit: 'ml' })
  // No figures per serving: 100 of the unit its label has.
  expect(of({ serving_size: '15 ml', nutriments: { ...nutriments, 'energy-kcal_serving': 0 } })).toMatchObject({ calories: 800, fat: 93.333333, serving_size: '100 ml', serving_quantity: 100 })
  expect(of({ nutriments })).toMatchObject({ calories: 800, serving_size: '100 g', serving_quantity: 100, serving_unit: 'g' })
  // A serving nobody knows the size of must not get a made-up one.
  expect(of({ serving_size: '12 fl oz', serving_quantity: 'about 2', nutriments })).not.toHaveProperty('serving_quantity')
  expect(of({ brands: ['Coca-Cola', 'TCCC'], image_url: 'http://x.co/a.jpg' })).toEqual({
    name: 'P', brand: 'Coca-Cola, TCCC', calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, serving_size: '100 g', serving_quantity: 100, serving_unit: 'g', source: 'off',
  })
  expect(of({ image_url: 'https://x.co/a.jpg' })).toHaveProperty('image_url')
})

test.each([
  ['1 Tbsp (15 ml)', '', 'ml'], ['150ml', '', 'ml'], ['8 fl. oz (240 ml)', '', 'ml'], ['1l', '', 'ml'], ['1 serving (170 g)', '', 'g'], ['90.0g', '', 'g'],
  ['1/4 cup (7 g)', 'ml', 'g'], ['', 'ml', 'ml'], ['', 'g', 'g'], ['1 slice (30 g)', '', 'g'], ['1 bowl (250 g)', '', 'g'],
])('the unit of the label %j is right', (label, pack, unit) => expect(servingUnit(label, pack)).toBe(unit))
