import { expect, test } from 'vitest'
import { server } from './server.ts'

test('the workout in progress is kept as it was sent, one per person', async () => {
  const s = server()
  const [u, other] = [await s.user(), await s.user()]
  expect((await u.get('/active-session')).body).toEqual({ data: null })
  expect((await u.put('/active-session', { data: '{"a":1}' })).data).toEqual({ saved: true })
  await u.put('/active-session', { data: '{"a":"ü"}' })
  expect((await u.get('/active-session')).data).toEqual({ data: '{"a":"ü"}', updated_at: expect.stringMatching(/^20\d\d-\d\d-\d\dT[\d:]{8}Z$/) })
  expect((await other.get('/active-session')).data).toBe(null)
  await other.delete('/active-session')
  expect((await u.get('/active-session')).data).not.toBe(null)
  expect((await u.delete('/active-session')).data).toEqual({ deleted: true })
  expect((await u.get('/active-session')).data).toBe(null)
})

test('what a save refuses', async () => {
  const u = await server().user()
  const empty = await u.put('/active-session', { data: '' })
  expect([empty.status, empty.body]).toEqual([400, {
    error: 'Data is a required field.', code: 'INVALID_FIELDS', params: { violations: [{ code: 'REQUIRED', params: { field: 'data' } }] },
  }])
  expect((await u.put('/active-session', { data: {} })).body.code).toBe('NOT_TEXT')
  // Over the default 1 MB is fine, more than a row holds is not.
  expect((await u.put('/active-session', { data: 'a'.repeat(1_500_000) })).status).toBe(200)
  expect((await u.put('/active-session', { data: 'a'.repeat(2_100_000) })).status).toBe(413)
})
