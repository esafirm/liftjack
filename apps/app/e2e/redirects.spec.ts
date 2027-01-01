import { test, expect } from '@playwright/test'
import { LEGACY_ROUTES } from '../src/lib/legacyRoutes'

// Every old address is a 301 straight to its new path, with the query string intact, before any JS
// loads: Cloudflare's rules in apps/app/public/_redirects, the list of LEGACY_ROUTES. Not followed: a
// 200 would mean the app's page answered and only the client redirected.
const SAMPLE_PARAM = '42'
const QUERY = '?edit=1&note=a%20b'

const sample = (pattern: string) => pattern.replace(/:\w+/g, SAMPLE_PARAM)

for (const { from, to } of LEGACY_ROUTES) {
  test(`${from} is a 301 to ${to} with the query kept`, async ({ request }) => {
    const res = await request.get(sample(from) + QUERY, { maxRedirects: 0 })
    expect(res.status()).toBe(301)
    expect(res.headers()['location']).toBe(sample(to) + QUERY)
  })
}

test('a legacy URL without a query gets no stray "?"', async ({ request }) => {
  const res = await request.get('/food/log', { maxRedirects: 0 })
  expect(res.status()).toBe(301)
  expect(res.headers()['location']).toBe('/nutrition/log')
})

test('a CRLF in a captured id cannot inject a header', async ({ request }) => {
  const res = await request.get('/exercises/1%0d%0aX-Injected:%201', { maxRedirects: 0 })
  expect(res.headers()['x-injected']).toBeUndefined()
})

test('the new paths are served, not redirected', async ({ request }) => {
  for (const { to } of LEGACY_ROUTES) {
    const res = await request.get(sample(to), { maxRedirects: 0 })
    expect(res.status(), sample(to)).toBe(200)
  }
})

test('index.html revalidates and the hashed bundle is immutable', async ({ request }) => {
  const page = await request.get('/workouts')
  expect(page.headers()['cache-control']).toContain('must-revalidate')
  const bundle = (await page.text()).match(/src="(\/_expo\/static\/js\/web\/[^"]+\.js)"/)?.[1]
  expect(bundle).toBeTruthy()
  const res = await request.get(bundle!)
  expect(res.status()).toBe(200)
  expect(res.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
})
