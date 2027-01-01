import { expect, test } from 'vitest'
import { ranged } from '../src/range.ts'

const ask = (headers: Record<string, string>, method = 'GET') =>
  ranged(new Request('https://x.test/clips/a.mp4', { method, headers }), new Response('0123456789', { headers: { etag: '"a"', 'content-type': 'video/mp4' } }))

test.each([
  ['bytes=0-1', '01', 'bytes 0-1/10'],
  ['bytes=4-', '456789', 'bytes 4-9/10'],
  ['bytes=-3', '789', 'bytes 7-9/10'],
  ['bytes=8-99', '89', 'bytes 8-9/10'],
  ['bytes=-99', '0123456789', 'bytes 0-9/10'],
])('%s is a part of the file', async (range, body, said) => {
  const res = await ask({ range })
  expect(res.status).toBe(206)
  expect(res.headers.get('content-range')).toBe(said)
  expect(res.headers.get('content-type')).toBe('video/mp4')
  expect(await res.text()).toBe(body)
})

test('a range past the end is refused with the size', async () => {
  const res = await ask({ range: 'bytes=10-' })
  expect(res.status).toBe(416)
  expect(res.headers.get('content-range')).toBe('bytes */10')
})

test.each([{}, { range: 'bytes=-' }, { range: 'bytes=0-1,4-5' }, { range: 'bytes=0-1', 'if-range': '"old"' }])('%j gets the whole file', async (headers) => {
  const res = await ask(headers as Record<string, string>)
  expect(res.status).toBe(200)
  expect(res.headers.get('accept-ranges')).toBe('bytes')
  expect(await res.text()).toBe('0123456789')
})

test('a part of the same file is given when the player names its version', async () => {
  expect((await ask({ range: 'bytes=0-1', 'if-range': '"a"' })).status).toBe(206)
})
