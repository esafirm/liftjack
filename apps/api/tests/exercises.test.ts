import { expect, test } from 'vitest'
import { search } from '../src/stores/search.ts'
import { trackingTypes, visibleExercise } from '../src/stores/exercises.ts'
import { server } from './server.ts'

const find = (query: string, names: string[]) => search(query, names, (name) => ({ names: [name], also: [] }))

test('search: exact, then starts with it, then a word does, then the rest, by name within each', () => {
  expect(find(' PLANK ', ['Weighted Plank', 'Side Plank', 'Planking Row', 'Plank', 'Plank Jack', 'Zebra Plank Hold', 'Deplanked', 'Row']))
    .toEqual(['Plank', 'Plank Jack', 'Planking Row', 'Side Plank', 'Weighted Plank', 'Zebra Plank Hold', 'Deplanked'])
})

test('search: case, accents, spaces, hyphens and a plural s do not count', () => {
  const pushes = ['Push Up to Side Plank', 'Incline Push-Up', 'Pushups', 'Upright Row', 'Push Press']
  for (const q of ['push up', 'pushup', 'push-ups', 'Push Ups', 'PUSHUPS']) {
    expect(find(q, pushes), q).toEqual(['Pushups', 'Push Up to Side Plank', 'Incline Push-Up'])
  }
  expect(find('press militar', ['Curl', 'Préss Militar'])).toEqual(['Préss Militar'])
  expect(find('elevacion', ['Elevación lateral'])).toEqual(['Elevación lateral'])
  expect(find('élévation', ['Elevation laterale'])).toEqual(['Elevation laterale'])
  expect(find('curl con barra z', ['Curl con barra', 'Curl con barra Z'])).toEqual(['Curl con barra Z'])
  expect(find('crunches', ['Crunch', 'Leg Press'])).toEqual(['Crunch'])
  expect(find('abs', ['Cable Row', 'Squat To A Bench', 'Ab Roller'])).toEqual(['Ab Roller'])
  expect(find('ez bar', ['E-Z Curl Bar', 'Bar Dip'])).toEqual(['E-Z Curl Bar'])
  expect(find('farmers', ["Farmer's Walk"])).toEqual(["Farmer's Walk"])
  // Every key typed on the way finds it too.
  for (let n = 1; n <= 'pull-ups'.length; n++) expect(find('pull-ups'.slice(0, n), ['Pullups']), 'pull-ups'.slice(0, n)).toEqual(['Pullups'])
})

test('search: every word must be there, in any order, and signs are only themselves', () => {
  const names = ['Barbell Bench Press', 'Bench Dip', 'Lat Pullup', '50% Squat', 'Snake_Case']
  expect(find('press bench', names)).toEqual(['Barbell Bench Press'])
  expect(find('bench squat', names)).toEqual([])
  expect(find('lat pull ups', names)).toEqual(['Lat Pullup'])
  expect(find('%', names)).toEqual(['50% Squat'])
  expect(find('_', names)).toEqual(['Snake_Case'])
  expect(find('b%h', names)).toEqual([])
  expect(find(' - ', names)).toEqual([])
  expect(find('жим', ['Жим лёжа', 'Тяга'])).toEqual(['Жим лёжа'])
  expect(find('卧推', ['杠铃卧推', '深蹲'])).toEqual(['杠铃卧推'])
})

test('search: another name finds it after the one on screen, muscle and equipment after every name', () => {
  const items = [
    { names: ['Remo', 'Chest Row'], also: ['lats', 'cable'] },
    { names: ['Chest Fly'], also: ['chest', 'cable'] },
    { names: ['Aperturas', 'Chest'], also: ['chest', 'machine'] },
    { names: ['Flexiones', 'Pushups'], also: ['chest', 'body-only'] },
  ]
  const names = (q: string) => search(q, items, (i) => i).map((i) => i.names[0])
  expect(names('chest')).toEqual(['Aperturas', 'Chest Fly', 'Remo', 'Flexiones'])
  expect(names('cable chest')).toEqual(['Chest Fly', 'Remo'])
  expect(names('body only')).toEqual(['Flexiones'])
})

test('search: a long query of nonsense ends at once', () => {
  const at = performance.now()
  expect(find('a '.repeat(5000) + 'zz', ['a'.repeat(100)])).toHaveLength(1)
  expect(find('ab '.repeat(30) + 'zz', Array(500).fill('ab '.repeat(30)))).toEqual([])
  expect(performance.now() - at).toBeLessThan(2000)
})

/** A server whose own catalog doesn't get in the way: each name has a mark of its own. */
function catalog(names: string[]) {
  const s = server()
  return { s, ids: names.map((n) => s.exercise(n)) }
}
const names = (r: { data: { name: string }[] }) => r.data.map((e) => e.name)

test('a page never holds a better match than the one before', async () => {
  const { s } = catalog(['Qzz Lift 1', 'Big Qzz', 'Aqzz', 'Qzz', 'Qzz Lift 2', 'Also Qzz'])
  const u = await s.user()
  const pages = [1, 2, 3].map((p) => u.get(`/exercises?q=qzz&limit=2&page=${p}`))
  expect((await Promise.all(pages)).flatMap(names)).toEqual(['Qzz', 'Qzz Lift 1', 'Qzz Lift 2', 'Also Qzz', 'Big Qzz', 'Aqzz'])
})

test('the list filters by slug, whatever its case, and pages by name', async () => {
  const s = server()
  const u = await s.user()
  for (const n of ['Qa', 'Qb', 'Qc']) s.exercise(n, { muscle_group: 'test-muscle', category: 'cardio', equipment: 'sled' })
  s.exercise('Qd', { muscle_group: 'test-muscle', category: 'strength', equipment: 'sled' })
  expect(names(await u.get('/exercises?muscle_group=%20Test-Muscle&category=cardio&equipment=SLED'))).toEqual(['Qa', 'Qb', 'Qc'])
  expect(names(await u.get('/exercises?muscle_group=test-muscle&limit=2&page=2'))).toEqual(['Qc', 'Qd'])
  expect(names(await u.get('/exercises?muscle_group=test-muscle&limit=0&page=-1'))).toHaveLength(4)
  expect((await u.get('/exercises?muscle_group=nothing')).body).toEqual({ data: [] })
  expect((await s.call('GET', '/exercises')).status).toBe(401)
})

test('the list filters by what the clip is: filmed or drawn', async () => {
  const s = server()
  const u = await s.user()
  const slugs = async (query: string) => (await u.get(`/exercises?limit=2000&${query}`)).data.map((e: { slug?: string }) => e.slug)
  const all = await slugs(''), filmed = await slugs('video=filmed'), drawn = await slugs('video=drawn')
  expect(filmed).toContain('goblet-squat')
  expect(drawn).toContain('pec-deck')
  expect([...filmed, ...drawn].sort()).toEqual(all.sort())
  expect(await slugs('video=filmed&muscle_group=chest&q=press')).toContain('barbell-bench-press')
  expect(await slugs('video=anything')).toHaveLength(all.length)
  await u.post('/exercises', { name: 'Mine', muscle_group: 'chest' })
  expect(await slugs('mine=true')).toHaveLength(1)
  expect(await slugs('mine=true&video=drawn')).toEqual([])
})

test('an exercise as the clients read it', async () => {
  const s = server()
  const u = await s.user()
  const id = s.exercise('Qone', { muscle_group: 'chest' })
  const qone = {
    id, slug: 'test-qone', name: 'Qone', muscle_group: 'chest', secondary_muscles: [], category: 'strength', equipment: 'barbell',
    description: '', instructions: [], is_custom: false, archived: false, tracking_type: 'weight_reps',
  }
  expect((await u.get(`/exercises/${id}`)).data).toEqual(qone)
  expect((await u.get('/exercises?q=qone')).data).toEqual([qone])
  expect((await u.get('/exercises/999999')).body.code).toBe('EXERCISE_NOT_FOUND')
  expect((await u.get('/exercises/abc')).body.code).toBe('INVALID_EXERCISE_ID')
})

test('slugs fetches exactly those, all at once', async () => {
  const s = server()
  const u = await s.user()
  const all = Array.from({ length: 61 }, (_, i) => `Q${i}`)
  all.forEach((n) => s.exercise(n))
  const sixty = all.slice(0, 60).map((n) => `test-${n.toLowerCase()}`)
  expect(names(await u.get('/exercises?slugs=test-q3,test-q1,%20test-q3,test-none&limit=1'))).toEqual(['Q1', 'Q3'])
  expect((await u.get(`/exercises?slugs=${sixty.join()}&limit=50&locale=es`)).data).toHaveLength(60)
  expect((await u.get(`/exercises?slugs=${[...sixty, 'test-q60'].join()}`)).body).toMatchObject({ code: 'VALIDATION_FAILED', params: { violations: [{ code: 'TOO_MANY_ITEMS' }] } })
  expect((await u.get('/exercises?slugs=')).data).toEqual([])
})

test('text is the locale\'s, then its language\'s, then English, field by field', async () => {
  const s = server()
  const u = await s.user()
  const id = s.exercise('Qrow')
  s.ctx.db.run(`UPDATE exercises SET description = 'Pull.', instructions = '["Pull."]' WHERE id = ?`, id)
  const translate = (locale: string, name: string, description: string, steps: string) =>
    s.ctx.db.run('INSERT INTO exercise_translations (exercise_id, locale, name, description, instructions) VALUES (?, ?, ?, ?, ?)', id, locale, name, description, steps)
  translate('es', 'Qremo', 'Tira.', '["Tira."]')
  translate('es-MX', 'Qremo mexicano', '', '[]')
  const read = async (locale: string) => {
    const { name, description, instructions } = (await u.get(`/exercises/${id}?locale=${locale}`)).data
    return [name, description, ...instructions]
  }
  expect(await read('es')).toEqual(['Qremo', 'Tira.', 'Tira.'])
  expect(await read('ES-ar')).toEqual(['Qremo', 'Tira.', 'Tira.'])
  expect(await read('es-mx')).toEqual(['Qremo mexicano', 'Pull.', 'Pull.'])
  for (const english of ['', 'en', 'de', 'e', '-es', 'es_MX', 'x'.repeat(40)]) expect(await read(english), english).toEqual(['Qrow', 'Pull.', 'Pull.'])
  // Found by either name, shown in the reader's.
  expect(names(await u.get('/exercises?q=qremo&locale=es'))).toEqual(['Qremo'])
  expect(names(await u.get('/exercises?q=qrow&locale=es'))).toEqual(['Qremo'])
  expect(names(await u.get('/exercises?q=qremo'))).toEqual([])
})

test('a row gone from the catalog is not listed but still opens', async () => {
  const s = server()
  const u = await s.user()
  const id = s.exercise('Qgone')
  s.ctx.db.run('UPDATE exercises SET upstream_missing_at = CURRENT_TIMESTAMP WHERE id = ?', id)
  expect((await u.get('/exercises?q=qgone')).data).toEqual([])
  expect((await u.get(`/exercises/${id}`)).status).toBe(200)
})

test('a tracking type of one\'s own on a catalog exercise', async () => {
  const s = server()
  const [a, b] = [await s.user(), await s.user()]
  const id = s.exercise('Qcarry')
  const set = (type: unknown, as = a) => as.put(`/exercises/${id}/tracking-type`, { tracking_type: type })
  expect((await set(' Time ')).data).toMatchObject({ tracking_type: 'time', tracking_type_overridden: true })
  expect((await set('reps')).data.tracking_type).toBe('reps')
  expect((await b.get(`/exercises/${id}`)).data).not.toHaveProperty('tracking_type_overridden')
  expect(trackingTypes(s.ctx, a.id, [id, id, 999999])).toEqual(new Map([[id, 'reps']]))
  expect(trackingTypes(s.ctx, b.id, [id])).toEqual(new Map([[id, 'weight_reps']]))

  // Its own type again is no override.
  expect((await set('weight_reps')).data).not.toHaveProperty('tracking_type_overridden')
  expect(s.ctx.db.all('SELECT * FROM exercise_tracking_overrides')).toEqual([])
  await set('time')
  expect((await a.delete(`/exercises/${id}/tracking-type`)).data.tracking_type).toBe('weight_reps')

  expect((await set('laps')).body).toMatchObject({ code: 'INVALID_TAXONOMY', params: { field: 'tracking_type' } })
  expect((await set(3)).body.code).toBe('NOT_TEXT')
  const own = (await a.post('/exercises', { name: 'Mine', muscle_group: 'chest' })).data.id
  expect((await a.put(`/exercises/${own}/tracking-type`, { tracking_type: 'time' })).body.code).toBe('INVALID_EXERCISE_ID')
  expect((await b.put(`/exercises/${own}/tracking-type`, { tracking_type: 'time' })).body.code).toBe('EXERCISE_NOT_FOUND')
  expect((await b.delete(`/exercises/${own}/tracking-type`)).body.code).toBe('EXERCISE_NOT_FOUND')
  expect(trackingTypes(s.ctx, b.id, [own]).size).toBe(0)
  expect([visibleExercise(s.ctx, a.id, own), visibleExercise(s.ctx, b.id, own), visibleExercise(s.ctx, b.id, id), visibleExercise(s.ctx, b.id, 999999)])
    .toEqual([true, false, true, false])
})
