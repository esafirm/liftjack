import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { createCustomExercise } from '../src/stores/custom-exercises.ts'
import { CATEGORIES, EQUIPMENT, MUSCLES } from '../src/stores/taxonomy.ts'
import { TRACKING_TYPES } from '../src/stores/tracking-type.ts'
import { server } from './server.ts'

const UUID = '0b7d2f6e-4a6c-4c55-9d0e-2f1f0c6a7b11'
const body = (name: string, more = {}) => ({ name, muscle_group: 'chest', ...more })

test('the slugs are those the app offers', () => {
  const shared = (file: string) => JSON.parse(readFileSync(new URL(`../../../packages/shared/src/utils/${file}.json`, import.meta.url), 'utf8'))
  const form = shared('customExerciseTaxonomy')
  expect([...MUSCLES].sort()).toEqual([...form.muscles].sort())
  expect([...EQUIPMENT].sort()).toEqual([...form.equipment].sort())
  expect([...CATEGORIES].sort()).toEqual([...form.categories].sort())
  expect(TRACKING_TYPES).toEqual(shared('trackingTypes').types)
})

test('a new exercise is cleaned up and gets the defaults', async () => {
  const s = server()
  const u = await s.user()
  const made = await u.post('/exercises', {
    name: ' \u200bSled\tPush ', muscle_group: ' Quadriceps', secondary_muscles: ['quadriceps', 'Glutes', 'glutes', ' '], description: '1. Push\r\n\r\n  hard ', instructions: null,
  })
  expect(made.status).toBe(201)
  expect(made.data).toEqual({
    id: made.data.id, name: 'Sled Push', muscle_group: 'quadriceps', secondary_muscles: ['glutes'], category: 'strength', equipment: 'body-only',
    description: '1. Push\nhard', instructions: ['1. Push', 'hard'], is_custom: true, archived: false, tracking_type: 'weight_reps',
  })
  expect((await u.post('/exercises', body('Row', { category: 'cardio', instructions: [], description: 'x' }))).data).toMatchObject({ tracking_type: 'distance_time', instructions: [], description: '' })
  expect((await u.post('/exercises', body('Split', { category: 'stretching', tracking_type: 'reps' }))).data.tracking_type).toBe('reps')
})

test('what can\'t be made, and why', async () => {
  const u = await server().user()
  const code = async (b: object) => {
    const r = await u.post('/exercises', b)
    return [r.status, r.body.code, r.body.params?.field ?? r.body.params?.max ?? r.body.params?.violations?.map((v: any) => `${v.code} ${v.params.field}`).join()]
  }
  for (const [field, b] of Object.entries({
    muscle_group: body('n', { muscle_group: 'full-body' }), equipment: body('n', { equipment: 'none' }), category: body('n', { category: 'yoga' }),
    secondary_muscles: body('n', { secondary_muscles: ['abs'] }), tracking_type: body('n', { tracking_type: 'laps' }),
  })) expect(await code(b)).toEqual([422, 'INVALID_TAXONOMY', field])
  expect(await code({ name: ' ' })).toEqual([422, 'VALIDATION_FAILED', 'REQUIRED name,REQUIRED muscle_group'])
  expect(await code(body('é'.repeat(101)))).toEqual([422, 'VALIDATION_FAILED', 'TOO_LONG name'])
  expect(await code(body('n', { secondary_muscles: MUSCLES.slice(0, 12) }))).toEqual([422, 'VALIDATION_FAILED', 'TOO_MANY_ITEMS secondary_muscles'])
  expect((await code(body('a\nb')))[1]).toBe('DISPLAY_NAME_CONTROL_CHARS')
  expect(await code(body('n', { instructions: Array(31).fill('x') }))).toEqual([422, 'INSTRUCTIONS_TOO_MANY', 30])
  expect(await code(body('n', { instructions: ['a\nb'] }))).toEqual([422, 'INSTRUCTION_CONTROL_CHARS', undefined])
  expect(await code(body('n', { instructions: ['x'.repeat(301)] }))).toEqual([422, 'INSTRUCTION_TOO_LONG', 300])
  expect(await code(body('n', { instructions: Array(7).fill('x'.repeat(300)) }))).toEqual([422, 'INSTRUCTIONS_TEXT_TOO_LONG', 2000])
  expect((await code(body('n', { client_id: 'nope' })))[1]).toBe('INVALID_CLIENT_ID')
  expect(await code(body('n', { name: 3 }))).toEqual([400, 'NOT_TEXT', 'name'])
  expect((await u.get('/exercises?mine=true')).data).toEqual([])
})

test('a name is one user\'s once, in any case, and free again when archived', async () => {
  const s = server()
  const [a, b] = [await s.user(), await s.user()]
  s.exercise('Qpress')
  const first = (await a.post('/exercises', body('Qpress'))).data.id
  expect((await b.post('/exercises', body('Qpress'))).status).toBe(201)
  expect((await a.post('/exercises', body('QPRESS'))).body).toMatchObject({ code: 'EXERCISE_NAME_TAKEN', params: { name: 'QPRESS' } })
  await a.post('/exercises', body('Élévation'))
  expect((await a.post('/exercises', body('éLÉVATION'))).status).toBe(409)
  expect((await a.put(`/exercises/${first}`, body('élévation'))).body.code).toBe('EXERCISE_NAME_TAKEN')
  // Its own name in another case is no clash.
  expect((await a.put(`/exercises/${first}`, body('qpress'))).data.name).toBe('qpress')

  await a.post(`/exercises/${first}/archive`)
  expect((await a.post('/exercises', body('QPress'))).status).toBe(201)
  expect((await a.post(`/exercises/${first}/unarchive`)).body).toMatchObject({ code: 'EXERCISE_NAME_TAKEN', params: { name: 'qpress' } })
  expect((await a.get(`/exercises/${first}`)).data.archived).toBe(true)
})

test('at most 500 that are not archived', async () => {
  const s = server()
  const u = await s.user()
  const { id } = (await u.post('/exercises', body('First'))).data
  await u.post(`/exercises/${id}/archive`)
  s.ctx.db.run(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 500) INSERT INTO exercises (name, owner_user_id) SELECT 'x' || i, ? FROM n`, u.id)
  expect((await u.post('/exercises', body('More'))).body).toMatchObject({ code: 'CUSTOM_EXERCISE_LIMIT', params: { limit: 500 } })
  expect((await u.post(`/exercises/${id}/unarchive`)).body.code).toBe('CUSTOM_EXERCISE_LIMIT')
})

test('a create sent twice makes one, and another user\'s request id is not given away', async () => {
  const s = server()
  const [a, b] = [await s.user(), await s.user()]
  const first = await a.post('/exercises', body('Sled', { client_id: UUID }))
  const again = await a.post('/exercises', body('Sled', { client_id: UUID }))
  expect([first.status, again.status, again.data.id]).toEqual([201, 200, first.data.id])
  const other = await b.post('/exercises', body('Sled', { client_id: UUID }))
  expect(other.status).toBe(201)
  expect(other.data.id).not.toBe(first.data.id)
  expect(createCustomExercise(s.ctx, a.id, body('x', { client_id: UUID }))).toEqual({ id: first.data.id, created: false })
})

test('an edit replaces everything but a tracking type it leaves out', async () => {
  const u = await server().user()
  const { id } = (await u.post('/exercises', body('Hold', { tracking_type: 'time', instructions: ['Up'] }))).data
  expect((await u.put(`/exercises/${id}`, { name: 'Hang', muscle_group: 'lats', equipment: 'cable' })).data)
    .toMatchObject({ name: 'Hang', muscle_group: 'lats', equipment: 'cable', instructions: [], tracking_type: 'time' })
})

test('only its owner can see or change one, and nobody the catalog', async () => {
  const s = server()
  const [a, b] = [await s.user(), await s.user()]
  const secret = (await a.post('/exercises', body('Secret Lift'))).data.id
  const own = (await b.post('/exercises', body('Own'))).data.id
  const p = `/exercises/${secret}`
  const tries = [
    b.get(p), b.put(p, body('Hijack')), b.post(`${p}/archive`), b.post(`${p}/unarchive`), b.get(`${p}/usage`), b.post(`${p}/merge`, { into_id: own }),
  ]
  for (const r of await Promise.all(tries)) expect([r.status, r.body.code]).toEqual([404, 'EXERCISE_NOT_FOUND'])
  expect((await b.post(`/exercises/${own}/merge`, { into_id: secret })).body.code).toBe('INVALID_MERGE_TARGET')
  expect((await a.get(p)).data).toMatchObject({ name: 'Secret Lift', archived: false })

  expect((await a.get('/exercises?mine=true')).data.map((e: any) => e.name)).toEqual(['Secret Lift'])
  for (const q of ['?q=secret', '?limit=2000']) expect((await a.get(`/exercises${q}`)).data.some((e: any) => e.is_custom)).toBe(false)
  expect((await b.get('/exercises?mine=true&q=secret')).data).toEqual([])

  const c = `/exercises/${s.exercise('Qcatalog')}`
  for (const r of await Promise.all([a.put(c, body('x')), a.post(`${c}/archive`), a.post(`${c}/merge`, { into_id: secret })])) {
    expect([r.status, r.body.code]).toEqual([403, 'EXERCISE_NOT_CUSTOM'])
  }
})

/** Rows of workouts and programs, straight into the database. */
function rows(s: ReturnType<typeof server>, uid: number) {
  const { run } = s.ctx.db
  return {
    workout(...exercises: number[]) {
      const { id } = run("INSERT INTO workouts (user_id, name) VALUES (?, 'W')", uid)
      exercises.forEach((e, i) => run('INSERT INTO workout_exercises (workout_id, exercise_id, order_index) VALUES (?, ?, ?)', id, e, i))
      return id
    },
    program: () => run("INSERT INTO programs (user_id, name) VALUES (?, 'P')", uid).id,
    day(program: number, blocks: { exercise: number; reps?: number[]; notes?: string; superset?: number }[]) {
      const { id } = run('INSERT INTO program_days (program_id) VALUES (?)', program)
      blocks.forEach((b, i) => {
        const pe = run('INSERT INTO program_exercises (program_id, program_day_id, exercise_id, order_index, notes, superset_group) VALUES (?, ?, ?, ?, ?, ?)',
          program, id, b.exercise, i, b.notes ?? '', b.superset ?? null).id
        b.reps?.forEach((r, n) => run('INSERT INTO program_sets (program_exercise_id, set_number, target_reps) VALUES (?, ?, ?)', pe, n + 1, r))
      })
      return id
    },
  }
}

test('a merge moves only the user\'s rows, makes one block of two on a program day, and archives the source', async () => {
  const s = server()
  const [u, other] = [await s.user(), await s.user()]
  const from = (await u.post('/exercises', body('Presss'))).data.id
  const [press, row] = [s.exercise('Qpress'), s.exercise('Qrow')]
  const mine = rows(s, u.id)
  const both = mine.workout(from, press)
  mine.workout(from, from)
  rows(s, other.id).workout(press)
  const program = mine.program()
  const shared = mine.day(program, [
    { exercise: press, reps: [11, 12] }, { exercise: row, superset: 1 }, { exercise: from, reps: [31, 32, 33], notes: 'slow', superset: 1 }, { exercise: row },
  ])
  const single = mine.day(program, [{ exercise: from, reps: [5] }])

  expect((await u.get(`/exercises/${from}/usage?into=${press}`)).data).toEqual({ workouts: 2, program_days: 2, shared_program_days: 1 })
  expect((await u.get(`/exercises/${press}/usage`)).data).toEqual({ workouts: 1, program_days: 1, shared_program_days: 0 })
  expect((await u.post(`/exercises/${from}/merge`, { into_id: from })).body.code).toBe('INVALID_MERGE_TARGET')
  expect((await u.post(`/exercises/${from}/merge`, { into_id: 999999 })).body.code).toBe('INVALID_MERGE_TARGET')
  expect((await u.get(`/exercises/${from}`)).data.archived).toBe(false)

  expect((await u.post(`/exercises/${from}/merge`, { into_id: press })).data).toMatchObject({
    moved_workouts: 2, moved_program_days: 2, combined_program_days: 1, into: { id: press, name: 'Qpress', is_custom: false },
  })
  const { all } = s.ctx.db
  // A logged workout keeps its two blocks: that is what was done.
  expect(all('SELECT exercise_id FROM workout_exercises WHERE workout_id = ?', both)).toEqual([{ exercise_id: press }, { exercise_id: press }])
  expect(all('SELECT exercise_id, order_index, notes, superset_group FROM program_exercises WHERE program_day_id = ? ORDER BY order_index', shared)).toEqual([
    { exercise_id: press, order_index: 0, notes: 'slow', superset_group: null },
    { exercise_id: row, order_index: 1, notes: '', superset_group: null },
    { exercise_id: row, order_index: 2, notes: '', superset_group: null },
  ])
  const sets = (day: number) => all<{ n: number; r: number }>(
    'SELECT s.set_number AS n, s.target_reps AS r FROM program_sets s JOIN program_exercises e ON e.id = s.program_exercise_id WHERE e.program_day_id = ? ORDER BY n', day).map((x) => [x.n, x.r])
  expect(sets(shared)).toEqual([[1, 11], [2, 12], [3, 31], [4, 32], [5, 33]])
  expect(sets(single)).toEqual([[1, 5]])

  expect((await u.get(`/exercises/${from}`)).data).toMatchObject({ archived: true, merged_into_id: press })
  expect((await u.get('/exercises?mine=true')).data).toEqual([])
  // An archived one is no target.
  const late = (await u.post('/exercises', body('Late'))).data.id
  expect((await u.post(`/exercises/${late}/merge`, { into_id: from })).body.code).toBe('INVALID_MERGE_TARGET')
  const back = (await u.post(`/exercises/${from}/unarchive`)).data
  expect(back.archived).toBe(false)
  expect(back).not.toHaveProperty('merged_into_id')
})
