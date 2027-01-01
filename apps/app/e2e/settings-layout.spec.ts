import type { Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { test, expect } from './fixtures'
import { WIDTH_GROUPS, sweepWidths } from './widths'

// Settings and sign-in from a phone to a wide window. Settings is a centred max-w-2xl column of rows
// whose drill-ins are real links.
const SIDEBAR = 240

async function open(page: Page, path: string, width: number, height = 800) {
  await page.setViewportSize({ width, height })
  await page.goto(path)
  await expect(page.getByRole('main')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

const box = async (l: ReturnType<Page['locator']>) => (await l.boundingBox())!

async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  return violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`)
}

test.describe('settings', () => {
  for (const widths of WIDTH_GROUPS) {
    test(`settings and name do not scroll horizontally at ${widths.join('/')}px`, async ({ page }, testInfo) => {
      for (const path of ['/settings', '/settings/name']) {
        await open(page, path, widths[0])
        await sweepWidths(page, testInfo, path.slice(1).replace('/', '-'), widths, { shoot: [390, 1280, 1920], height: 800 })
      }
    })
  }

  test('at 1280 settings is a centred column no wider than max-w-2xl', async ({ page }) => {
    await open(page, '/settings', 1280)
    const main = await box(page.getByRole('main'))
    expect(main.width).toBeLessThanOrEqual(672)
    expect(Math.abs(main.x + main.width / 2 - (SIDEBAR + (1280 - SIDEBAR) / 2))).toBeLessThanOrEqual(2)
  })

  test('the account rows that open a page are links to it', async ({ page }) => {
    await open(page, '/settings', 1280)
    for (const [name, href] of [[/^Name/, '/settings/name'], [/^Import & export/, '/settings/data']] as const) {
      await expect(page.getByRole('link', { name })).toHaveAttribute('href', href)
    }
    // A row that opens a sheet, and one that acts, stay buttons.
    await expect(page.getByRole('button', { name: /^Language/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Sign out/ })).toBeVisible()
  })

  test('a row link opens its page, and Back returns to settings', async ({ page }) => {
    await open(page, '/settings', 1280)
    await page.getByRole('link', { name: /^Name/ }).click()
    await expect(page).toHaveURL(/\/settings\/name$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/settings$/)
  })

  test('the back link is a phone affordance: beside the sidebar Settings opens from any page', async ({ page }) => {
    await open(page, '/settings', 390)
    await expect(page.getByRole('button', { name: 'Go back' })).toBeVisible()
    await open(page, '/settings', 1280)
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Go back' })).toHaveCount(0)
  })

  for (const [name, path, width] of [
    ['settings 1280', '/settings', 1280],
    ['settings 390', '/settings', 390],
    ['name 1280', '/settings/name', 1280],
  ] as const) {
    test(`axe: ${name} has no structural violations`, async ({ page }) => {
      await open(page, path, width)
      expect(await axe(page)).toEqual([])
    })
  }
})

test.describe('sign in', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  for (const widths of WIDTH_GROUPS) {
    test(`sign in does not scroll horizontally at ${widths.join('/')}px`, async ({ page }, testInfo) => {
      await open(page, '/login', widths[0])
      await sweepWidths(page, testInfo, 'login', widths, { shoot: [390, 1280, 1920], height: 800 })
    })
  }

  for (const [width, height] of [[320, 568], [390, 844], [1280, 720]] as const) {
    test(`at ${width}x${height} the button is on screen without scrolling @mobile`, async ({ page }) => {
      await open(page, '/login', width, height)
      await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeInViewport({ ratio: 1 })
    })
  }

  for (const width of [390, 1280]) {
    test(`axe: sign in at ${width} has no structural violations`, async ({ page }) => {
      await open(page, '/login', width)
      expect(await axe(page)).toEqual([])
    })
  }

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('the bar holds still', async ({ page }) => {
      await open(page, '/login', 1280)
      expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0)
    })
  })
})
