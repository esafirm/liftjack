import { createHash } from 'node:crypto'
import { CATALOG, type CatalogExercise } from './catalog/index.ts'
import type { Db } from './db.ts'

const numbered = (steps: string[]) => steps.map((s, i) => `${i + 1}. ${s}`).join('\n')

/** What the server remembers about its own data, such as which catalog it holds. */
export function metaStore(db: Db) {
  db.script('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
  return {
    get: (key: string) => db.get<{ value: string }>('SELECT value FROM meta WHERE key = ?', key)?.value,
    set: (key: string, value: string) => {
      db.run('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, value)
    },
  }
}

/**
 * Brings the catalog rows of `exercises` to the data that ships with this version. Runs at every start,
 * so it reads one row and stops when this catalog is the one already held.
 */
export function seedCatalog(db: Db, catalog: readonly CatalogExercise[] = CATALOG) {
  const json = JSON.stringify(catalog)
  const version = createHash('sha256').update(json).digest('hex')
  const meta = metaStore(db)
  if (meta.get('catalog') === version) return

  db.tx(() => {
    const slugOf = new Map(catalog.map((e) => [e.name, e.slug]))
    const slugs = new Set(catalog.map((e) => e.slug))
    for (const held of db.all<{ id: number; slug: string | null; name: string; gone: number }>(
      'SELECT id, slug, name, upstream_missing_at IS NOT NULL AS gone FROM exercises WHERE owner_user_id IS NULL',
    )) {
      // Names are unique, so a row gives up a name another exercise now has before that one takes it.
      if (slugOf.has(held.name) && slugOf.get(held.name) !== held.slug)
        db.run('UPDATE exercises SET name = ? WHERE id = ?', `${held.name} (${held.slug ?? held.id})`, held.id)
      // Hidden, never deleted: workouts and programs point at it.
      if (!held.gone && !slugs.has(held.slug ?? ''))
        db.run('UPDATE exercises SET upstream_missing_at = CURRENT_TIMESTAMP WHERE id = ?', held.id)
    }

    // One parameter holds the whole catalog, and only the rows that differ are written.
    db.run(
      `INSERT INTO exercises (slug, name, muscle_group, secondary_muscles, category, equipment, tracking_type, instructions, description)
       SELECT value->>'slug', value->>'name', value->>'muscle_group', value->'secondary_muscles', value->>'category',
              value->>'equipment', value->>'tracking_type', value->'instructions', value->>'description'
       FROM json_each(?) WHERE true
       ON CONFLICT (slug) DO UPDATE SET
         name = excluded.name, muscle_group = excluded.muscle_group, secondary_muscles = excluded.secondary_muscles,
         category = excluded.category, equipment = excluded.equipment, tracking_type = excluded.tracking_type,
         instructions = excluded.instructions, description = excluded.description, upstream_missing_at = NULL
       WHERE owner_user_id IS NULL AND (name, muscle_group, secondary_muscles, category, equipment, tracking_type, instructions, upstream_missing_at)
         IS NOT (excluded.name, excluded.muscle_group, excluded.secondary_muscles, excluded.category, excluded.equipment, excluded.tracking_type, excluded.instructions, NULL)`,
      // An app that reads only the description still shows numbered steps.
      JSON.stringify(catalog.map((e) => ({ ...e, description: numbered(e.instructions) }))),
    )
    db.run(
      `INSERT INTO exercise_translations (exercise_id, locale, name, description, instructions)
       SELECT e.id, 'es', value->>'name', value->>'description', value->'instructions'
       FROM json_each(?) JOIN exercises e ON e.slug = value->>'slug' AND e.owner_user_id IS NULL WHERE true
       ON CONFLICT (exercise_id, locale) DO UPDATE SET
         name = excluded.name, description = excluded.description, instructions = excluded.instructions, origin = excluded.origin
       WHERE (name, instructions) IS NOT (excluded.name, excluded.instructions)`,
      JSON.stringify(catalog.map((e) => ({ slug: e.slug, ...e.es, description: numbered(e.es.instructions) }))),
    )
    meta.set('catalog', version)
  })
}
