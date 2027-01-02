import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import taxonomy from '../../../packages/shared/src/utils/customExerciseTaxonomy.json' with { type: 'json' }
import tracking from '../../../packages/shared/src/utils/trackingTypes.json' with { type: 'json' }
import { clipOf, creditOf, isDrawn } from '../../../packages/shared/src/utils/clips.ts'
import { ALIASES } from '../src/catalog/aliases.ts'
import { CATALOG } from '../src/catalog/index.ts'
import { seedCatalog } from '../src/catalog.ts'
import { migrate } from '../src/schema.ts'
import { nodeDb } from './server.ts'

const STARTER_PLANS = `barbell-squat goblet-squat leg-press romanian-deadlift barbell-deadlift hip-thrust walking-lunge bulgarian-split-squat
  leg-curl leg-extension standing-calf-raise barbell-bench-press dumbbell-bench-press incline-dumbbell-press pushup overhead-press
  dumbbell-shoulder-press lateral-raise face-pull barbell-row one-arm-dumbbell-row seated-cable-row lat-pulldown pullup inverted-row
  dumbbell-curl triceps-pushdown plank dead-bug glute-bridge kettlebell-swing bodyweight-squat reverse-lunge pike-pushup back-extension`.split(/\s+/)

const bySlug = new Map(CATALOG.map((e) => [e.slug, e]))
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const twice = (list: string[]) => list.filter((v, i) => list.indexOf(v) !== i)

test('every row is complete and uses the slugs the app knows', () => {
  expect(CATALOG.length).toBeGreaterThanOrEqual(200)
  for (const e of CATALOG) {
    expect(e.slug, e.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(taxonomy.muscles, e.slug).toEqual(expect.arrayContaining([e.muscle_group, ...e.secondary_muscles]))
    expect(twice([e.muscle_group, ...e.secondary_muscles]), e.slug).toEqual([])
    expect(taxonomy.equipment, e.slug).toContain(e.equipment)
    expect(taxonomy.categories, e.slug).toContain(e.category)
    expect(tracking.types, e.slug).toContain(e.tracking_type)
    for (const steps of [e.instructions, e.es.instructions]) {
      expect(steps.length, e.slug).toBeGreaterThanOrEqual(3)
      expect(steps.length, e.slug).toBeLessThanOrEqual(5)
      for (const s of steps) expect(s, e.slug).toMatch(/^[A-ZÁÉÍÓÚ].*\.$/)
    }
    expect(e.es.instructions.length, e.slug).toBe(e.instructions.length)
  }
})

test('no two exercises share a slug or a name, in either language', () => {
  expect(twice(CATALOG.map((e) => e.slug))).toEqual([])
  expect(twice(CATALOG.map((e) => key(e.name)))).toEqual([])
  expect(twice(CATALOG.map((e) => key(e.es.name)))).toEqual([])
})

test('the starter plans and the names other apps export find their exercise', () => {
  expect(STARTER_PLANS.filter((s) => !bySlug.has(s))).toEqual([])
  expect(ALIASES.filter(([, slug]) => !bySlug.has(slug))).toEqual([])
  expect(twice(ALIASES.map(([name]) => key(name)))).toEqual([])
})

test('every muscle and the equipment of the filters has exercises', () => {
  expect(taxonomy.muscles.filter((m) => !CATALOG.some((e) => e.muscle_group === m))).toEqual([])
  expect(taxonomy.equipment.filter((q) => !CATALOG.some((e) => e.equipment === q))).toEqual([])
})

function seeded(catalog = CATALOG.slice(0, 4)) {
  const db = nodeDb()
  migrate(db)
  seedCatalog(db, catalog)
  return { db, catalog, row: (slug: string) => db.get<any>('SELECT * FROM exercises WHERE slug = ?', slug) }
}

test('seeding stores both languages as the stores read them', () => {
  const { db, catalog, row } = seeded()
  const [e] = catalog as [(typeof CATALOG)[number]]
  const held = row(e.slug)
  expect(held).toMatchObject({ name: e.name, muscle_group: e.muscle_group, equipment: e.equipment, tracking_type: e.tracking_type, owner_user_id: null, upstream_missing_at: null })
  expect(JSON.parse(held.secondary_muscles)).toEqual(e.secondary_muscles)
  expect(JSON.parse(held.instructions)).toEqual(e.instructions)
  expect(held.description.split('\n')[1]).toBe(`2. ${e.instructions[1]}`)
  const es = db.get<any>("SELECT * FROM exercise_translations WHERE exercise_id = ? AND locale = 'es'", held.id)
  expect(es).toMatchObject({ name: e.es.name, origin: 'human' })
  expect(JSON.parse(es.instructions)).toEqual(e.es.instructions)
})

test('a start with the same catalog writes nothing', () => {
  const { db, catalog, row } = seeded()
  db.run("UPDATE exercises SET name = 'touched' WHERE slug = ?", catalog[0]!.slug)
  const changes = () => db.get<{ n: number }>('SELECT total_changes() AS n')!.n
  const before = changes()
  seedCatalog(db, catalog)
  expect(changes()).toBe(before)
  expect(row(catalog[0]!.slug).name).toBe('touched')
})

test('a new version keeps ids, hides what it dropped and brings back what returns', () => {
  const { db, catalog, row } = seeded()
  const [a, b, c, d] = catalog.map((e) => row(e.slug).id)
  const [first, second, third, fourth] = catalog as [any, any, any, any]
  // The first two swap names, the third is dropped and the fourth takes its name.
  const next = [{ ...first, name: second.name }, { ...second, name: first.name }, { ...fourth, name: third.name, es: { ...fourth.es, name: 'Nuevo' } }]
  seedCatalog(db, next)
  expect([row(first.slug), row(second.slug), row(fourth.slug)].map((r) => [r.id, r.name])).toEqual([[a, second.name], [b, first.name], [d, third.name]])
  expect(row(third.slug)).toMatchObject({ id: c, upstream_missing_at: expect.any(String) })
  expect(db.get("SELECT name FROM exercise_translations WHERE exercise_id = ? AND locale = 'es'", d!)).toMatchObject({ name: 'Nuevo' })

  seedCatalog(db, catalog)
  expect(catalog.map((e) => row(e.slug))).toMatchObject(catalog.map((e, i) => ({ id: [a, b, c, d][i], name: e.name, upstream_missing_at: null })))
})

test("a new version leaves people's own exercises and choices alone", () => {
  const { db, catalog, row } = seeded()
  const { id: uid } = db.run("INSERT INTO users (email) VALUES ('a@b.co')")
  const mine = db.run('INSERT INTO exercises (name, muscle_group, owner_user_id) VALUES (?, ?, ?)', catalog[0]!.name, 'neck', uid).id
  db.run("INSERT INTO exercise_tracking_overrides (user_id, exercise_id, tracking_type) VALUES (?, ?, 'time')", uid, row(catalog[1]!.slug).id)
  const own = () => [db.get('SELECT * FROM exercises WHERE id = ?', mine), db.all('SELECT * FROM exercise_tracking_overrides')]
  const before = own()
  seedCatalog(db, catalog.slice(0, 2))
  expect(own()).toEqual(before)
})

test('a clip is either filmed, with a credit, or drawn, and CREDITS.md names each filmed one', () => {
  expect(CATALOG.filter((e) => !!creditOf(e.slug) === isDrawn(e.slug)).map((e) => e.slug)).toEqual([])
  const credits = readFileSync(new URL('../../app/public/clips/CREDITS.md', import.meta.url), 'utf8')
  const filmed = credits.slice(0, credits.indexOf('## Drawn'))
  const named = [...filmed.matchAll(/^- ([a-z0-9-]+): /gm)].map((m) => m[1]).sort()
  expect(named).toEqual(CATALOG.filter((e) => creditOf(e.slug)).map((e) => e.slug).sort())
})

test('every exercise has a clip, with a still', () => {
  const file = (path: string) => existsSync(new URL(`../../app/public${path.split('?')[0]}`, import.meta.url))
  const complete = (clip = '') => file(clip) && file(clip.replace('.mp4', '.jpg'))
  expect(CATALOG.filter((e) => !clipOf(e.slug) || !complete(clipOf(e.slug))).map((e) => e.slug)).toEqual([])
})
