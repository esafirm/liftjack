import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { API_BASE as API } from './config'
import { cleanupSeed } from './seedHelpers'

// The cross-tab rule (src/lib/tabStacks.ts, issue #301) as a phone user meets it on the web. The bar
// has three places. The workouts belong to Today and keep a stack of their own: it survives a switch,
// and Today itself is always one press away.
const WORKOUT = 'E2E Tab Stacks Workout'

let workoutId: number
let token: string

const nav = (page: Page) => page.getByRole('navigation', { name: 'Primary' })
const tab = (page: Page, name: string) => nav(page).getByRole('link', { name, exact: true })
const main = (page: Page) => page.getByRole('main')
const atPath = (p: string | RegExp) => (u: URL | string) =>
  typeof p === 'string' ? new URL(u).pathname === p : p.test(new URL(u).pathname)

// The detail's own Back button. It says "Back": it can be reached from Home, the list or a link.
const detailBack = (page: Page) => main(page).getByRole('button', { name: 'Back', exact: true })
const listCard = (page: Page) => main(page).getByRole('link', { name: new RegExp(WORKOUT) })

async function openList(page: Page) {
  await main(page).getByRole('link', { name: 'Past workouts' }).click()
  await expectWorkoutsList(page)
}

async function expectWorkoutsList(page: Page) {
  await expect(page).toHaveURL(atPath('/workouts'))
  await expect(listCard(page)).toBeVisible()
  await expect(detailBack(page)).toHaveCount(0)
}

test.describe('Tab stacks', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test.beforeAll(async ({ request, workerAuth }) => {
    token = workerAuth.token
    const headers = { Authorization: `Bearer ${token}` }
    await cleanupSeed(request, token, `${API}/workouts?limit=100`, `${API}/workouts`, w => w.name === WORKOUT)
    const exerciseId = (await (await request.get(`${API}/exercises?limit=1`, { headers })).json()).data[0].id
    const res = await request.post(`${API}/workouts`, {
      headers,
      data: {
        name: WORKOUT, duration: 2700, started_at: new Date().toISOString(),
        exercises: [{ exercise_id: exerciseId, order_index: 0, notes: '', sets: [{ set_number: 1, reps: 10, weight: 135 }] }],
      },
    })
    const body = await res.json()
    if (!body.data?.id) throw new Error(`Failed to seed "${WORKOUT}": ${JSON.stringify(body)}`)
    workoutId = body.data.id
  })

  test.afterAll(async ({ request }) => {
    await cleanupSeed(request, token, `${API}/workouts?limit=100`, `${API}/workouts`, w => w.name === WORKOUT)
  })

  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await expect(tab(page, 'Today')).toBeVisible()
  })

  test('Today stays lit over the workouts, and pressing it goes back to Today', async ({ page }) => {
    await openList(page)
    await expect(tab(page, 'Today')).toHaveAttribute('aria-current', 'page')
    await tab(page, 'Today').click()
    await expect(page).toHaveURL(atPath('/'))
    await expect(main(page).getByRole('link', { name: 'Past workouts' })).toBeVisible()
  })

  test('a workout opened from the list goes back to the list, in the app and in the browser', async ({ page }) => {
    await openList(page)
    for (const back of [() => detailBack(page).click(), () => page.goBack()]) {
      await listCard(page).click()
      await expect(page).toHaveURL(atPath(`/workouts/${workoutId}`))
      await expect(detailBack(page)).toBeVisible()
      await back()
      await expectWorkoutsList(page)
    }
  })

  test('browser Back from the list returns to Today', async ({ page }) => {
    await openList(page)
    await page.goBack()
    await expect(page).toHaveURL(atPath('/'))
  })

  test('Progress stays lit over the weight page', async ({ page }) => {
    await tab(page, 'Progress').click()
    await expect(page).toHaveURL(atPath('/progress'))
    await page.goto('/weight')
    await expect(tab(page, 'Progress')).toHaveAttribute('aria-current', 'page')
  })
})
