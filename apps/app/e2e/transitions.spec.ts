import type { Page } from '@playwright/test'
import { API_BASE as API } from './config'
import { test, expect } from './fixtures'
import { cleanupSeed } from './seedHelpers'

const NAME = 'Transitions Upper'

// Notes every page move the app makes: its kind, and what travels from the old page to the new.
async function noteMoves(page: Page) {
  await page.addInitScript(() => {
    const moves: string[] = []
    Object.assign(window, { moves })
    if (!document.startViewTransition) return
    const real = document.startViewTransition.bind(document)
    document.startViewTransition = ((change: () => Promise<void>) => real(async () => {
      await change()
      const names = Array.from(document.querySelectorAll<HTMLElement>('[style*="view-transition-name"]')).map((el) => el.style.viewTransitionName)
      moves.push([document.documentElement.dataset.move, ...names.sort()].join(' '))
    })) as typeof document.startViewTransition
  })
}
const moves = (page: Page) => page.evaluate(() => (window as unknown as { moves: string[] }).moves)

test.describe('page moves', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test.beforeAll(async ({ request, workerAuth }) => {
    const r = await request.post(`${API}/workouts`, {
      headers: { Authorization: `Bearer ${workerAuth.token}` },
      data: { name: NAME, duration: 1800, started_at: new Date().toISOString(), exercises: [] },
    })
    expect(r.ok()).toBe(true)
  })
  test.afterAll(async ({ request, workerAuth }) => {
    await cleanupSeed(request, workerAuth.token, `${API}/workouts?limit=100`, `${API}/workouts`, (w) => w.name === NAME)
  })

  test('the name of a workout travels into its page and back', async ({ page }) => {
    await noteMoves(page)
    await page.goto('/workouts')
    const row = page.locator('[data-part="row"]').filter({ hasText: NAME })
    await expect(row).toBeVisible()
    await page.waitForLoadState('networkidle')
    await row.getByRole('link').click()
    await expect(page.getByRole('heading', { level: 1, name: NAME })).toBeVisible()
    await expect.poll(() => moves(page)).toEqual(['push page-bar page-title'])
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(/\/workouts$/)
    await expect.poll(() => moves(page)).toEqual(['push page-bar page-title', 'pop page-bar page-title'])
    // Nothing is left named, or the next move would take it along.
    await expect.poll(() => page.locator('[style*="view-transition-name"]').count()).toBe(0)
    await expect(page.locator('html')).not.toHaveAttribute('data-move')
  })

  test('a tap during a move is not lost', async ({ page }) => {
    await noteMoves(page)
    await page.goto('/')
    const bar = page.getByRole('navigation', { name: 'Primary' })
    await bar.getByText('Food').click()
    await bar.getByText('Progress').click()
    await expect(page).toHaveURL(/\/progress$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Progress' })).toBeVisible()
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('pages change at once', async ({ page }) => {
      await noteMoves(page)
      await page.goto('/')
      await page.getByRole('navigation', { name: 'Primary' }).getByText('Food').click()
      await expect(page).toHaveURL(/\/nutrition$/)
      expect(await moves(page)).toEqual([])
    })
  })
})
