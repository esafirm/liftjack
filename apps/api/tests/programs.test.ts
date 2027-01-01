import { expect, test } from 'vitest'
import { server } from './server.ts'

async function setup() {
  const s = server()
  return { s, u: await s.user(), bench: s.exercise('Bench'), row: s.exercise('Row') }
}
type User = Awaited<ReturnType<ReturnType<typeof server>['user']>>

test('a program reads back whole', async () => {
  const { u, bench } = await setup()
  const { status, data: p } = await u.post('/programs', {
    name: 'PPL', notes: 'n',
    days: [
      { name: 'Push', exercises: [{ exercise_id: bench, notes: 'slow', rest_seconds: 90, sets: [{ target_reps: 5, target_weight: 102.5 }, { set_number: 7, target_duration: 30, target_distance: 1.5 }] }] },
      { name: 'Rest', is_rest_day: true, exercises: [{ exercise_id: bench }] },
    ],
  })
  expect(status).toBe(201)
  const [push, rest] = p.days
  const e = push.exercises[0]
  expect(p).toEqual({
    id: p.id, user_id: u.id, name: 'PPL', notes: 'n', created_at: '2026-12-16T12:00:00Z', current_day_index: 0,
    days: [
      { id: push.id, program_id: p.id, order_index: 0, is_rest_day: false, name: 'Push', exercises: [{
        id: e.id, program_day_id: push.id, exercise_id: bench, notes: 'slow', rest_seconds: 90, superset_group: null,
        exercise: { id: bench, slug: 'test-bench', name: 'Bench', muscle_group: 'chest', secondary_muscles: [], category: 'strength', equipment: 'barbell', description: '', is_custom: false, archived: false, tracking_type: 'weight_reps' },
        sets: [
          { id: e.sets[0].id, program_exercise_id: e.id, set_number: 1, target_reps: 5, target_weight: 102.5, target_duration: 0, target_distance: 0 },
          { id: e.sets[1].id, program_exercise_id: e.id, set_number: 7, target_reps: 0, target_weight: 0, target_duration: 30, target_distance: 1.5 },
        ],
      }] },
      { id: rest.id, program_id: p.id, order_index: 1, is_rest_day: true, name: 'Rest', exercises: [] },
    ],
  })
  expect((await u.get(`/programs/${p.id}`)).data).toEqual(p)
  expect((await u.get('/programs?q=pP')).data).toEqual([p])
  expect((await u.get('/programs?q=legs')).data).toEqual([])
  expect((await u.post('/programs', { name: 'Empty' })).data).toMatchObject({ days: [], current_day_index: 0 })
})

test('a program that breaks a rule is refused with its code', async () => {
  const { u, bench } = await setup()
  const broken = async (days: object[]) => {
    const { status, body } = await u.post('/programs', { name: 'A', days })
    return [status, body.params?.violations ?? body.code]
  }
  const split = [1, null, 1].map((superset_group) => ({ exercise_id: bench, superset_group }))
  expect(await broken([{ exercises: split }])).toEqual([422, [{ code: 'SUPERSET_NOT_CONTIGUOUS' }]])
  // A rest day's exercises are dropped, so they can't be wrong.
  expect((await broken([{ is_rest_day: true, exercises: split }]))[0]).toBe(201)
  const sets = Array.from({ length: 499 }, () => ({ target_reps: 1 }))
  const days = (n: number) => Array.from({ length: n }, () => ({ exercises: [{ exercise_id: bench, sets }] }))
  expect(await broken(days(4))).toEqual([422, [{ code: 'TOO_MANY_PROGRAM_ROWS', params: { max: 2000 } }]])
  expect(await broken([{ exercises: [{ exercise_id: 987_654 }] }])).toEqual([400, 'UNKNOWN_EXERCISES'])
  expect((await u.post('/programs', {})).body.params.violations).toEqual([{ code: 'REQUIRED', params: { field: 'name' } }])
  expect((await u.get('/programs/x')).body.code).toBe('INVALID_PROGRAM_ID')
})

test('another user can neither read nor change a program', async () => {
  const { s, u } = await setup()
  const other = await s.user()
  const { data } = await u.post('/programs', { name: 'A', days: [{ name: 'D' }] })
  const path = `/programs/${data.id}`
  const answers = [await other.get(path), await other.put(path, { name: 'Mine' }), await other.delete(path), await other.post(`${path}/suggestions/resolve`, {})]
  for (const a of answers) expect([a.status, a.body.code]).toEqual([404, 'PROGRAM_NOT_FOUND'])
  // Another program's day in an edit is a new day there, and stays what it was here.
  const own = (await other.post('/programs', { name: 'B' })).data
  const edited = (await other.put(`/programs/${own.id}`, { name: 'B', days: [{ id: data.days[0].id, name: 'Taken' }] })).data
  expect(edited.days[0].id).not.toBe(data.days[0].id)
  expect((await u.get(path)).data).toEqual(data)
  expect((await u.delete(path)).data).toEqual({ deleted: true })
  expect((await u.get(path)).status).toBe(404)
})

test('deleting a program keeps its workouts', async () => {
  const { u } = await setup()
  const { data: p } = await u.post('/programs', { name: 'A', days: [{ name: 'D' }] })
  await u.post('/workouts', { name: 'W', program_id: p.id, program_day_id: p.days[0].id })
  await u.delete(`/programs/${p.id}`)
  expect((await u.get('/workouts')).data).toHaveLength(1)
})

/** A program with a letter per day, '-' for rest, and what a test does with it. */
async function cycle(u: User, pattern: string) {
  const days = [...pattern].map((name) => ({ name, is_rest_day: name === '-' }))
  let program = (await u.post('/programs', { name: pattern, days })).data
  const read = async () => (program = (await u.get(`/programs/${program.id}`)).data)
  let minute = 0
  return {
    day: (name: string) => program.days.find((d: any) => d.name === name),
    due: async () => {
      const p = await read()
      // The list works it out the same way.
      expect((await u.get('/programs')).data.find((x: any) => x.id === p.id).current_day_index).toBe(p.current_day_index)
      return p.days[p.current_day_index]?.name
    },
    async log(name?: string, started_at = `2026-12-01T10:${String(minute++).padStart(2, '0')}:00Z`) {
      const program_day_id = name && program.days.find((d: any) => d.name === name).id
      return (await u.post('/workouts', { name: 'W', program_id: program.id, program_day_id, started_at })).data.id as number
    },
    async edit(days: object[], flags: object = {}) {
      expect((await u.put(`/programs/${program.id}`, { name: 'P', days, ...flags })).status).toBe(200)
      await read()
    },
  }
}

test('the day due is the workout day after the last one logged', async () => {
  const { u } = await setup()
  const p = await cycle(u, 'A-B-C')
  expect(await p.due()).toBe('A')
  const seen = []
  for (const day of ['A', 'B', 'C', 'A', 'A', 'C']) {
    await p.log(day)
    seen.push(await p.due())
  }
  expect(seen).toEqual(['B', 'C', 'A', 'B', 'B', 'A'])
  // By instant, whatever the zone it was sent in and the order it was saved in.
  await p.log('A', '2026-12-02T08:00:00+08:00')
  await p.log('B', '2026-12-02T07:00:00+08:00')
  expect(await p.due()).toBe('B')
})

test('workouts of a client that sends no day advance it by one each', async () => {
  const { u } = await setup()
  const p = await cycle(u, 'AB--C-')
  const seen = []
  for (let i = 0; i < 4; i++) {
    await p.log()
    seen.push(await p.due())
  }
  expect(seen).toEqual(['B', 'C', 'A', 'B'])
  await p.log('C')
  await p.log()
  expect(await p.due()).toBe('B')
  expect(await (await cycle(u, '--')).due()).toBe('-')
})

test('a workout links only to a workout day of a program of the user', async () => {
  const { s, u } = await setup()
  const other = await s.user()
  const mine = await cycle(u, 'A-')
  const theirs = await cycle(other, 'X')
  const { id } = (await u.get('/programs')).data[0]
  const linked = async (program_id: number | undefined, program_day_id: number) => {
    const w = (await u.post('/workouts', { name: 'W', program_id, program_day_id })).data.id
    return s.ctx.db.get<{ program_day_id: number | null }>('SELECT program_day_id FROM workouts WHERE id = ?', w)!.program_day_id
  }
  expect(await linked(id, mine.day('A').id)).toBe(mine.day('A').id)
  expect(await linked(id, mine.day('-').id)).toBe(null)
  expect(await linked(undefined, mine.day('A').id)).toBe(null)
  expect(await linked(id, theirs.day('X').id)).toBe(null)
  expect(await linked(theirs.day('X').program_id, theirs.day('X').id)).toBe(null)
  expect(await linked(id, 987_654)).toBe(null)
})

test('an edit keeps what was logged with the day, wherever it goes', async () => {
  const { u } = await setup()
  const p = await cycle(u, 'ABC')
  await p.log('A')
  await p.edit([{ ...p.day('C') }, { ...p.day('A'), name: 'A2' }, { ...p.day('B') }])
  expect(await p.due()).toBe('B')
  // Without ids, by position: an old client's rename.
  await p.edit(['C', 'A3', 'B3'].map((name) => ({ name })))
  expect(await p.due()).toBe('B3')
})

test.each([2, 3])('the workouts of a day that went do not count, %i of them', async (times) => {
  const { u } = await setup()
  const removed = await cycle(u, 'ABC')
  await removed.log('A')
  for (let i = 0; i < times; i++) await removed.log('B')
  await removed.edit([removed.day('A'), removed.day('C')])
  expect(await removed.due()).toBe('C')

  const rested = await cycle(u, 'ABC')
  await rested.log('A')
  for (let i = 0; i < times; i++) await rested.log('C')
  await rested.edit([rested.day('A'), rested.day('B'), { ...rested.day('C'), is_rest_day: true }])
  expect(await rested.due()).toBe('B')

  const replaced = await cycle(u, 'AB')
  for (let i = 0; i < times; i++) await replaced.log('A')
  await replaced.edit([{ name: 'X' }, { name: 'Y' }], { day_ids_known: true })
  expect(await replaced.due()).toBe('X')
})

test('an edit replaces the exercises of a day, and one from an old client keeps its supersets', async () => {
  const { s, u, bench, row } = await setup()
  const pair = [bench, row].map((exercise_id) => ({ exercise_id, superset_group: 4, sets: [{ target_reps: 5 }] }))
  const { data: p } = await u.post('/programs', { name: 'A', days: [{ name: 'D1', exercises: pair }, { name: 'D2', exercises: pair }] })
  const groups = (x: any) => x.days.map((d: any) => d.exercises.map((e: any) => e.superset_group))
  // A label belongs to its day.
  expect(groups(p)).toEqual([[1, 1], [1, 1]])
  const edit = async (...exercises: object[][]) => (await u.put(`/programs/${p.id}`, { name: 'A', days: exercises.map((e, i) => ({ id: p.days[i].id, exercises: e })) })).data
  const old = [{ exercise_id: row }, { exercise_id: bench }]
  expect(groups(await edit(old, [{ exercise_id: bench }]))).toEqual([[1, 1], [null]])
  expect(groups(await edit(old.map((e) => ({ ...e, superset_group: null }))))).toEqual([[null, null]])
  expect(s.ctx.db.get('SELECT COUNT(*) AS n FROM program_sets')).toEqual({ n: 0 })
})

/** A routine of one exercise with these targets, and its sets as the API has them. */
async function routine(u: User, exercise_id: number, ...targets: [weight: number, reps: number][]) {
  const { data } = await u.post('/programs', { name: 'Push A', days: [{ exercises: [{ exercise_id, sets: targets.map(([target_weight, target_reps]) => ({ target_weight, target_reps })) }] }] })
  const sets = async () => (await u.get(`/programs/${data.id}`)).data.days[0].exercises[0].sets as any[]
  const ids = (await sets()).map((s) => s.id as number)
  return {
    id: data.id as number, ids, sets,
    suggested: async () => (await sets()).map((s) => (s.suggested_reps === undefined ? null : [s.suggested_weight, s.suggested_reps, s.suggested_is_pr ?? false])),
    finish: async (...logged: [weight: number, reps: number, more?: object][]) => (await u.post('/workouts', {
      name: 'W', program_id: data.id, exercises: [{ exercise_id, sets: logged.map(([weight, reps, more], i) => ({ weight, reps, program_set_id: ids[i], ...more })) }],
    })),
  }
}

test('a finished workout suggests targets, upward only', async () => {
  const { u, bench } = await setup()
  const r = await routine(u, bench, [100, 5], [100, 5], [100, 5], [100, 8], [100, 5])
  await u.post('/workouts', { name: 'Before', exercises: [{ exercise_id: bench, sets: [{ weight: 102, reps: 3 }, { weight: 200, reps: 1, is_warmup: true }] }] })
  const { data } = await r.finish([105, 4], [100, 6], [100.0000001, 5], [95, 12], [150, 5, { is_warmup: true }])
  expect(data.progression).toEqual({ program_id: r.id, program_name: 'Push A', count: 2, is_pr: true })
  expect(await r.suggested()).toEqual([[105, 4, true], [100, 6, false], null, null, null])
  // Nothing is applied until the user says so.
  expect((await r.sets()).map((s) => s.target_weight)).toEqual([100, 100, 100, 100, 100])
  expect(data).not.toHaveProperty('program_id')
  expect((await u.get(`/workouts/${data.id}`)).data).not.toHaveProperty('progression')
})

test('a pending suggestion is only replaced by a better one', async () => {
  const { u, bench } = await setup()
  const r = await routine(u, bench, [100, 5])
  await r.finish([110, 5])
  expect((await r.finish([105, 5])).data).not.toHaveProperty('progression')
  expect(await r.suggested()).toEqual([[110, 5, true]])
  await r.finish([115, 5])
  expect(await r.suggested()).toEqual([[115, 5, true]])
})

test('a repeat of a save suggests nothing twice', async () => {
  const { u, bench } = await setup()
  const r = await routine(u, bench, [100, 5])
  const body = { name: 'W', client_id: '0b9f2a52-6f0e-4a53-9a39-0d8c9f3a5b11', program_id: r.id, exercises: [{ exercise_id: bench, sets: [{ weight: 105, reps: 5, program_set_id: r.ids[0] }] }] }
  expect((await u.post('/workouts', body)).data.progression.count).toBe(1)
  await u.post(`/programs/${r.id}/suggestions/resolve`, { dismiss: r.ids })
  const again = await u.post('/workouts', body)
  expect(again.status).toBe(200)
  expect(again.data).not.toHaveProperty('progression')
  expect(await r.suggested()).toEqual([null])
})

test('suggestions are accepted or dismissed, only in the program they belong to', async () => {
  const { s, u, bench } = await setup()
  const other = await s.user()
  const r = await routine(u, bench, [100, 5], [100, 5])
  const theirs = await routine(other, bench, [50, 5])
  // Neither a guessed program nor a guessed set reaches another user's routine.
  await other.post('/workouts', { name: 'W', program_id: r.id, exercises: [{ exercise_id: bench, sets: [{ weight: 999, reps: 9, program_set_id: r.ids[0] }] }] })
  await other.post('/workouts', { name: 'W', program_id: theirs.id, exercises: [{ exercise_id: bench, sets: [{ weight: 999, reps: 9, program_set_id: r.ids[0] }] }] })
  expect(await r.suggested()).toEqual([null, null])

  await r.finish([105, 5], [110, 4])
  await other.post(`/programs/${theirs.id}/suggestions/resolve`, { accept: r.ids })
  expect(await r.suggested()).toEqual([[105, 5, true], [110, 4, true]])
  const { status, data } = await u.post(`/programs/${r.id}/suggestions/resolve`, { accept: [r.ids[0]], dismiss: [r.ids[1]] })
  expect(status).toBe(200)
  expect(data.days[0].exercises[0].sets.map((x: any) => [x.target_weight, x.target_reps, 'suggested_weight' in x])).toEqual([[105, 5, false], [100, 5, false]])
  expect((await u.post(`/programs/${r.id}/suggestions/resolve`, { accept: Array(501).fill(1) })).body.params.violations).toEqual([{ code: 'TOO_MANY_ITEMS', params: { field: 'accept', max: 500 } }])
})

test('a suggestion that fails leaves the workout saved, and nothing of itself', async () => {
  const { s, u, bench } = await setup()
  const r = await routine(u, bench, [100, 5], [100, 5])
  s.ctx.db.script(`CREATE TRIGGER broken BEFORE UPDATE ON program_sets WHEN NEW.id = ${r.ids[1]} BEGIN SELECT RAISE(ABORT, 'broken'); END`)
  const { error } = console
  console.error = () => {}
  const { status, data } = await r.finish([105, 5], [105, 5])
  console.error = error
  expect(status).toBe(201)
  expect(data).not.toHaveProperty('progression')
  expect((await u.get('/workouts')).data).toHaveLength(1)
  expect(await r.suggested()).toEqual([null, null])
})
