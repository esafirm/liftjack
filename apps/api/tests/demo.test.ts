import { expect, test } from 'vitest'
import { seedCatalog } from '../src/catalog.ts'
import { DEMO_PASSWORD, seedDemo } from '../src/demo.ts'
import { checkPassword } from '../src/password.ts'
import { DEMO_EMAIL } from '../src/stores/users.ts'
import { server } from './server.ts'

const TABLES = ['programs', 'program_days', 'program_exercises', 'program_sets', 'workouts', 'workout_exercises', 'sets', 'weight_logs', 'food_logs', 'saved_foods', 'user_settings']

async function demo(now: string) {
  const s = server({ config: { demoMode: true }, now })
  await seedDemo(s.ctx)
  const { db } = s.ctx
  const one = <T = any>(sql: string, ...p: any[]) => db.get<T>(sql, ...p)!
  /** All it holds without the ids, which count on. */
  const dump = () => TABLES.map((t) => db.all<any>(`SELECT * FROM ${t}`).map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !/(^|_)id$|^(created|updated|onboarded)_at$/.test(k)))))
  const counts = () => TABLES.map((t) => one(`SELECT COUNT(*) AS n FROM ${t}`).n)
  return { ...s, db, one, dump, counts }
}

test('the demo signs in and holds twelve weeks that end today', async () => {
  const d = await demo('2026-12-16T00:00:30Z')
  const user = d.one('SELECT * FROM users')
  expect(user).toMatchObject({ email: DEMO_EMAIL, is_admin: 0 })
  expect(await checkPassword(DEMO_PASSWORD, user.password_hash)).toBe(true)
  expect(d.one('SELECT MAX(logged_on) AS last, MIN(logged_on) AS first FROM weight_logs').last).toBe('2026-12-16')
  expect(d.one('SELECT MAX(logged_on) AS last FROM food_logs').last).toBe('2026-12-16')
  // Tuesday's session is done, Thursday's is next.
  expect(d.one('SELECT name, substr(started_at, 1, 10) AS day FROM workouts ORDER BY started_at DESC LIMIT 1')).toEqual({ name: 'Lower A', day: '2026-12-15' })
  expect(d.one('SELECT MIN(substr(started_at, 1, 10)) AS day FROM workouts').day).toBe('2026-09-28')
  const future = ['SELECT started_at AS at FROM workouts', 'SELECT logged_at AS at FROM food_logs', 'SELECT logged_at AS at FROM weight_logs']
    .flatMap((sql) => d.db.all<{ at: string }>(sql)).filter((r) => r.at > '2026-12-16 00:00:30')
  expect(future).toEqual([])
})

test('the lifts get heavier, with a lighter week, and today has the best ones', async () => {
  const d = await demo('2026-12-19T12:00:00Z')
  const tops = d.db.all<{ w: number }>(`SELECT MAX(s.weight) AS w FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id
    JOIN workouts w ON w.id = we.workout_id JOIN exercises e ON e.id = we.exercise_id
    WHERE e.slug = 'barbell-squat' AND s.is_warmup = 0 GROUP BY w.id ORDER BY w.started_at`).map((r) => r.w)
  expect(tops).toHaveLength(12)
  const light = tops.splice(6, 1)[0]!
  expect(light).toBeLessThan(tops[5]!)
  expect(tops).toEqual([...tops].sort((a, b) => a - b))
  expect(tops.at(-1)).toBeGreaterThan(tops[0]!)
  const next = d.one(`SELECT MAX(ps.target_weight) AS w FROM program_sets ps JOIN program_exercises pe ON pe.id = ps.program_exercise_id JOIN exercises e ON e.id = pe.exercise_id WHERE e.slug = 'barbell-squat'`).w
  expect(next).toBeGreaterThanOrEqual(tops.at(-1)!)
})

test('every set says what its exercise asks for, and a superset has company', async () => {
  const d = await demo('2026-12-19T12:00:00Z')
  const odd = d.db.all(`SELECT e.slug FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id JOIN exercises e ON e.id = we.exercise_id
    WHERE NOT CASE e.tracking_type WHEN 'weight_reps' THEN s.reps > 0 AND s.weight > 0 WHEN 'reps' THEN s.reps > 0 AND s.weight = 0
      WHEN 'time' THEN s.duration > 0 AND s.reps = 0 WHEN 'distance_time' THEN s.distance > 0 AND s.duration > 0 ELSE 0 END`)
  expect(odd).toEqual([])
  expect(d.db.all('SELECT workout_id FROM workout_exercises WHERE superset_group IS NOT NULL GROUP BY workout_id HAVING COUNT(*) < 2')).toEqual([])
})

test('another start the same day writes nothing and keeps what a visitor did', async () => {
  const d = await demo('2026-12-16T08:00:00Z')
  d.db.run("UPDATE workouts SET notes = 'hello' WHERE id = (SELECT MAX(id) FROM workouts)")
  const changes = () => d.one('SELECT total_changes() AS n').n
  const before = changes()
  d.setNow('2026-12-16T23:59:59Z')
  seedCatalog(d.db)
  await seedDemo(d.ctx)
  expect(changes()).toBe(before)
})

test('a start on a later day is the demo of that day, without the old one or what visitors left', async () => {
  const d = await demo('2026-12-16T08:00:00Z')
  const { id, token_version } = d.one('SELECT id, token_version FROM users')
  const custom = d.db.run("INSERT INTO exercises (name, muscle_group, owner_user_id) VALUES ('Mine', 'chest', ?)", id).id
  const workout = d.db.run("INSERT INTO workouts (user_id, name) VALUES (?, 'Mine')", id).id
  d.db.run('INSERT INTO workout_exercises (workout_id, exercise_id) VALUES (?, ?)', workout, custom)
  const other = await d.user('b@example.com')
  d.db.run("INSERT INTO weight_logs (user_id, weight, logged_on) VALUES (?, 150, '2026-12-16')", other.id)

  d.setNow('2026-12-21T08:00:00Z')
  await seedDemo(d.ctx)
  expect(d.one('SELECT id, token_version FROM users WHERE email = ?', DEMO_EMAIL)).toEqual({ id, token_version })
  expect(d.db.all('SELECT weight FROM weight_logs WHERE user_id = ?', other.id)).toEqual([{ weight: 150 }])
  expect(d.one('SELECT COUNT(*) AS n FROM exercises WHERE owner_user_id IS NOT NULL').n).toBe(0)
  d.db.run('DELETE FROM users WHERE id = ?', other.id)

  const fresh = await demo('2026-12-21T08:00:00Z')
  expect(d.counts()).toEqual(fresh.counts())
  expect(d.dump()).toEqual(fresh.dump())
})

test('a changed password or a deleted account is put back', async () => {
  const d = await demo('2026-12-16T08:00:00Z')
  const was = d.one('SELECT token_version FROM users').token_version
  d.db.run("UPDATE users SET password_hash = 'taken', is_admin = 1")
  await seedDemo(d.ctx)
  const user = d.one('SELECT * FROM users')
  expect(user).toMatchObject({ is_admin: 0, token_version: was + 1 })
  expect(await checkPassword(DEMO_PASSWORD, user.password_hash)).toBe(true)

  d.db.run('DELETE FROM users')
  await seedDemo(d.ctx)
  expect(d.one('SELECT COUNT(*) AS n FROM workouts').n).toBeGreaterThan(40)
})

test('any weekday works', async () => {
  for (let day = 14; day < 21; day++) {
    const d = await demo(`2026-12-${day}T12:00:00Z`)
    expect(d.one('SELECT COUNT(*) AS n FROM workouts').n).toBeGreaterThan(40)
  }
})
