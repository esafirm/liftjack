import { expect, test } from 'vitest'
import { server } from './server.ts'

const ID1 = '5b1f7d0a-2f6e-4c1b-9a47-0c3e8d6b1a11'
const ID2 = '7c2a9e31-4d58-4f0b-8b62-1d4f9e7c2b22'

async function setup() {
  // The clock moves by days here.
  const s = server({ config: { jwtExpiry: 1e7 } })
  const u = await s.user()
  const add = (weight: number, day: string, at = `${day} 12:00:00`, uid = u.id) =>
    s.ctx.db.run('INSERT INTO weight_logs (user_id, weight, logged_at, logged_on) VALUES (?, ?, ?, ?)', uid, weight, at, day).id
  const weights = async (query = '') => (await u.get(`/weight${query}`)).data.map((w: any) => w.weight)
  return { s, u, add, weights }
}

test('a weigh-in comes back as it was saved', async () => {
  const { u } = await setup()
  const a = await u.post('/weight', { weight: 185.5, notes: 'morning', logged_at: '2026-07-16T20:00:00.5-05:00', client_id: ID1 })
  expect(a.status).toBe(201)
  expect(a.data).toEqual({
    id: 1, user_id: u.id, weight: 185.5, notes: 'morning', logged_at: '2026-07-17T01:00:00Z', logged_on: '2026-07-17',
    created_at: expect.stringMatching(/Z$/), client_id: ID1,
  })
  expect((await u.get('/weight/1')).data).toEqual(a.data)
  const plain = (await u.post('/weight', { weight: 180 })).data
  expect(plain).toEqual({ id: 2, user_id: u.id, weight: 180, logged_at: '2026-12-16T12:00:00Z', logged_on: '2026-12-16', created_at: expect.any(String) })
})

test('the list is newest day first, whatever the instant, and only the person\'s own', async () => {
  const { s, u, add, weights } = await setup()
  expect((await u.get('/weight')).body).toEqual({ data: [] })
  add(170, '2026-08-09', '2026-08-09 23:00:00')
  add(180, '2026-08-10', '2026-08-09 22:00:00')
  add(181, '2026-08-08')
  add(186, '2026-08-08')
  add(999, '2026-08-11', undefined, (await s.user()).id)
  expect(await weights()).toEqual([180, 170, 186, 181])
  expect(await weights('?limit=2&offset=1')).toEqual([170, 186])
  expect(await weights('?from=2026-08-09&to=2026-08-09')).toEqual([170])
  expect(await weights('?from=2026-08-09')).toEqual([180, 170])
  expect((await u.get('/weight?from=2026-08-09T12:00:00Z')).body.code).toBe('INVALID_FROM_DATE')
  expect((await u.get('/weight?to=nope')).body.code).toBe('INVALID_TO_DATE')
})

test('range=all is the whole history, which limit can not ask for', async () => {
  const { s, add, weights } = await setup()
  s.ctx.db.tx(() => {
    for (let i = 0; i < 1100; i++) add(i + 1, new Date(Date.UTC(2023, 0, 1 + i)).toISOString().slice(0, 10))
  })
  expect((await weights()).length).toBe(90)
  expect((await weights('?limit=1000')).length).toBe(1000)
  expect((await weights('?limit=1001')).length).toBe(90)
  const all = await weights('?range=all')
  expect([all.length, all[0], all.at(-1)]).toEqual([1100, 1100, 1])
  expect((await weights('?range=all&from=2023-01-02')).length).toBe(1099)
})

test('a day keeps one entry, by the day of the account\'s zone', async () => {
  const { s, u, weights } = await setup()
  s.ctx.db.run("UPDATE user_settings SET timezone = 'America/New_York'")
  const first = await u.post('/weight', { weight: 200, notes: 'am', logged_at: '2026-08-08T00:00:00Z' })
  // All three are August 7 in New York.
  for (const at of ['2026-08-08T03:00:00Z', '2026-08-07T20:00:00Z']) {
    const a = await u.post('/weight', { weight: 202, notes: 'pm', logged_at: at })
    expect([a.status, a.data.id, a.data.logged_on, a.data.notes]).toEqual([201, first.data.id, '2026-08-07', 'pm'])
  }
  // The day the device says goes before the account's.
  expect((await u.post('/weight', { weight: 203, logged_at: '2026-08-08T03:00:00Z', logged_on: '2026-08-08' })).data.logged_on).toBe('2026-08-08')
  expect(await weights()).toEqual([203, 202])
})

test('on_conflict=ask leaves the day\'s entry and says what it is', async () => {
  const { u, weights } = await setup()
  const ask = (weight: number, extra = {}) => u.post('/weight', { weight, logged_on: '2026-12-01', on_conflict: 'ask', ...extra })
  const first = await ask(180, { client_id: ID1 })
  expect(first.status).toBe(201)
  const again = await ask(179, { client_id: ID2 })
  expect([again.status, again.body.params, again.body.error]).toEqual([409, { existing_id: first.data.id, existing_weight: 180 }, 'You already logged a weight for that day.'])
  expect(await weights()).toEqual([180])
  // A retry of the first save is no conflict with itself.
  expect((await ask(180, { client_id: ID1 })).status).toBe(200)
  // The refused id was not used up.
  expect((await u.post('/weight', { weight: 179, logged_on: '2026-12-01', client_id: ID2 })).status).toBe(201)
  expect(await weights()).toEqual([179])
  expect((await ask(1, { on_conflict: 'merge' })).status).toBe(422)
})

test('what a save refuses', async () => {
  const { u, weights } = await setup()
  const code = async (body: object) => (({ status, body: b }) => [status, b.code])(await u.post('/weight', { weight: 180, ...body }))
  for (const weight of [0, -1, 2001]) expect(await code({ weight })).toEqual([422, 'VALIDATION_FAILED'])
  expect(await code({ logged_on: '2026-02-30' })).toEqual([400, 'INVALID_LOGGED_ON'])
  expect(await code({ logged_at: 'yesterday' })).toEqual([400, 'BODY_UNREADABLE'])
  for (const client_id of ['nope', ID1.toUpperCase()]) expect(await code({ client_id })).toEqual([422, 'INVALID_CLIENT_ID'])
  expect(await weights()).toEqual([])
})

test('a repeated save changes nothing, and one that was deleted or replaced is gone', async () => {
  const { s, u, weights } = await setup()
  const save = (weight: number, client_id?: string, logged_on = '2026-12-01') => u.post('/weight', { weight, logged_on, client_id })
  const first = await save(180, ID1)
  const replay = await save(150, ID1)
  expect([replay.status, replay.data]).toEqual([200, first.data])
  expect((await (await s.user()).post('/weight', { weight: 90, client_id: ID1 })).status).toBe(201)

  expect((await save(179, ID2)).data.client_id).toBe(ID2)
  const gone = await save(180, ID1)
  expect([gone.status, gone.body.code]).toEqual([410, 'ENTRY_DELETED'])
  expect((await save(178)).data.client_id).toBe(undefined)
  expect((await save(178, ID2)).status).toBe(410)
  expect(await weights()).toEqual([178])
})

test('a retry after its entry was deleted does not bring it back', async () => {
  const { u, weights } = await setup()
  const { id } = (await u.post('/weight', { weight: 180, client_id: ID1 })).data
  expect((await u.delete(`/weight/${id}`)).data).toEqual({ deleted: true })
  expect((await u.post('/weight', { weight: 180, client_id: ID1 })).status).toBe(410)
  expect(await weights()).toEqual([])
})

test('an entry moved to another day replaces the one there', async () => {
  const { u, weights } = await setup()
  const a = (await u.post('/weight', { weight: 180, logged_on: '2026-12-01', client_id: ID1 })).data
  await u.post('/weight', { weight: 181, logged_on: '2026-12-02', client_id: ID2 })
  await u.post('/weight', { weight: 182, logged_on: '2026-12-03' })
  const moved = await u.patch(`/weight/${a.id}`, { weight: 179, notes: 'x', logged_on: '2026-12-02', client_id: 'junk' })
  expect([moved.status, moved.data]).toMatchObject([200, { id: a.id, weight: 179, notes: 'x', logged_on: '2026-12-02', client_id: ID1 }])
  expect(await weights()).toEqual([182, 179])
  expect((await u.post('/weight', { weight: 181, logged_on: '2026-12-02', client_id: ID2 })).status).toBe(410)
})

test('another person\'s entry is not found', async () => {
  const { s, u, add, weights } = await setup()
  const id = add(200, '2026-12-01')
  const stranger = await s.user()
  for (const a of [await stranger.get(`/weight/${id}`), await stranger.patch(`/weight/${id}`, { weight: 1 }), await stranger.delete(`/weight/${id}`)]) {
    expect([a.status, a.body.code]).toEqual([404, 'ENTRY_NOT_FOUND'])
  }
  expect(await weights()).toEqual([200])
  expect((await u.get('/weight/x')).body.code).toBe('INVALID_ID')
})

test('the summary goes by day, over the whole history and the last 7 and 30 days', async () => {
  const { s, u, add } = await setup()
  expect((await u.get('/weight/stats')).data).toEqual({ latest: 0, starting: 0, min: 0, max: 0, avg: 0, total_entries: 0, change_7d: 0, change_30d: 0 })
  add(999, '2026-12-16', undefined, (await s.user()).id)
  // Today is December 16. The oldest day has the newest instant.
  add(180, '2026-11-06', '2026-12-16 11:00:00')
  add(178, '2026-11-16')
  add(176, '2026-12-09')
  add(171, '2026-12-15')
  add(175, '2026-12-15')
  expect((await u.get('/weight/stats')).data)
    .toEqual({ latest: 175, starting: 180, min: 171, max: 180, avg: 176, total_entries: 5, change_7d: -1, change_30d: -3 })
  s.setNow('2026-12-30T12:00:00Z')
  expect((await u.get('/weight/stats')).data).toMatchObject({ latest: 175, change_7d: 0, change_30d: -1 })
})
