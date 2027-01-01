import type { Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { test, expect } from './fixtures'
import { API_BASE } from './config'
import { blackhole } from './faults'
import { WIDTH_GROUPS, sweepWidths } from './widths'

// Today and Progress. Today holds one thing to do and a few links: on a phone the figure over the
// button, from lg the two side by side. Progress holds the lift, the muscles, the weeks and the
// weight, in two columns from lg. The account is seeded with one of everything.
const WORKOUT = 'E2E Dashboard Pull'
const SCREENS = [['today', '/', 'Past workouts'], ['progress', '/progress', 'Body weight']] as const

test.beforeAll(async ({ request, workerAuth }) => {
  const headers = { Authorization: `Bearer ${workerAuth.token}` }
  const list = await (await request.get(`${API_BASE}/workouts?limit=100`, { headers })).json()
  if ((list.data ?? []).some((w: { name: string }) => w.name === WORKOUT)) return

  const exId = (await (await request.get(`${API_BASE}/exercises?limit=1`, { headers })).json()).data[0].id
  for (const daysAgo of [1, 3]) {
    const res = await request.post(`${API_BASE}/workouts`, {
      headers,
      data: {
        name: WORKOUT, duration: 2700,
        started_at: new Date(Date.now() - daysAgo * 86400000).toISOString(),
        exercises: [{ exercise_id: exId, order_index: 0, notes: '', rest_seconds: 90, sets: [
          { set_number: 1, reps: 8, weight: 135 }, { set_number: 2, reps: 8, weight: 145 },
        ] }],
      },
    })
    expect(res.ok()).toBeTruthy()
  }
  for (const daysAgo of [2, 1, 0]) {
    const res = await request.post(`${API_BASE}/weight`, {
      headers, data: { weight: 180 - daysAgo, logged_at: new Date(Date.now() - daysAgo * 86400000).toISOString() },
    })
    expect(res.ok()).toBeTruthy()
  }
  const food = await request.post(`${API_BASE}/food`, {
    headers, data: { name: 'E2E Dashboard Oats', meal: 'breakfast', calories: 600, protein: 40, carbs: 70, fat: 12, logged_at: new Date().toISOString() },
  })
  expect(food.ok()).toBeTruthy()
})

async function open(page: Page, path: string, ready: string, width: number, height = 900) {
  await page.setViewportSize({ width, height })
  await page.goto(path)
  await expect(page.getByText(ready, { exact: true })).toBeVisible()
  await page.waitForLoadState('networkidle')
}

for (const [name, path, ready] of SCREENS) {
  for (const widths of WIDTH_GROUPS) {
    test(`${name} does not scroll horizontally at ${widths.join('/')}px`, async ({ page }, testInfo) => {
      await open(page, path, ready, widths[0])
      await sweepWidths(page, testInfo, name, widths)
    })
  }

  for (const width of [390, 1280]) {
    test(`axe: ${name} at ${width} has no violations`, async ({ page }) => {
      await open(page, path, ready, width)
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`)).toEqual([])
    })
  }
}

test('at 390 the button of Today is on the first screen, above the tabs @mobile', async ({ page }) => {
  await open(page, '/', 'Past workouts', 390, 844)
  const button = (await page.getByRole('main').getByRole('button', { name: 'Choose a program', exact: true }).boundingBox())!
  const tabs = (await page.getByRole('navigation', { name: 'Primary' }).boundingBox())!
  expect(button.height).toBe(72)
  expect(button.y + button.height).toBeLessThan(tabs.y)
})

test('keyboard: Tab reaches every link of Today', async ({ page }) => {
  await open(page, '/', 'Past workouts', 1280)
  const want = ['Past workouts', 'Programs', 'Exercises', 'Settings']
  const seen = new Set<string>()
  for (let i = 0; i < 40 && seen.size < want.length; i++) {
    await page.keyboard.press('Tab')
    const label = await page.evaluate(() => document.activeElement?.closest('main, [role="main"]') ? (document.activeElement as HTMLElement).innerText : '')
    for (const w of want) if (label.includes(w)) seen.add(w)
  }
  expect([...seen].sort()).toEqual([...want].sort())
})

// Cumulative Layout Shift over the load, skeleton to content. Shifts right after input do
// not count (that is the metric's own rule), and nothing is typed here anyway.
for (const [name, path, ready] of SCREENS) for (const width of [390, 1280]) {
  test(`loading ${name} shifts the layout by less than 0.1 at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number }
      w.__cls = 0
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!e.hadRecentInput) w.__cls += e.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    await open(page, path, ready, width)
    await page.waitForTimeout(1000)
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
    expect(cls).toBeLessThan(0.1)
  })
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  // Reanimated drives the skeleton shimmer from JS, so the check is whether any transform
  // keeps changing (as in motion.spec.ts), here on the wide skeleton.
  test('the wide loading skeleton holds still', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await blackhole(page, '**/api/v1/**')
    await page.goto('/')
    await expect(page.getByRole('main')).toBeVisible()
    await page.waitForTimeout(500)
    const transforms = () => page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('*')).map(el => el.style.transform).filter(Boolean).join('|'))
    const first = await transforms()
    await page.waitForTimeout(400)
    expect(await transforms()).toBe(first)
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0)
  })
})
