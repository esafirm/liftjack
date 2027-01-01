import { test, expect } from '@playwright/test'
import { signIn } from './signIn'

// Everything here starts signed out.
test.use({ storageState: { cookies: [], origins: [] } })

const google = 'Continue with Google'

test('Google is the one way in, and it leads to the app', { tag: '@mobile' }, async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('button')).toHaveCount(1)
  await expect(page.getByRole('textbox')).toHaveCount(0)

  // What the button asks for. Without an address the dev server signs in the demo account.
  await page.getByRole('button', { name: google }).click()
  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 20000 })
  expect(await page.evaluate(() => localStorage.getItem('access_token'))).toBeTruthy()
})

test('a new account is asked its questions first', async ({ page }) => {
  await signIn(page, `e2e-new-${Date.now()}@liftjack.local`)
  await expect(page).toHaveURL(/\/onboarding$/)
})

for (const [outcome, sentence] of [['cancelled', 'Google was closed before it was done.'], ['failed', "Couldn't sign in with Google."]] as const) {
  test(`coming back ${outcome} says so and offers another go`, async ({ page }) => {
    await page.goto(`/google?google=${outcome}`)
    await expect(page.getByRole('alert')).toContainText(sentence)
    await expect(page.getByRole('button', { name: google })).toBeVisible()
  })
}

test('an address bar that says ok is not a sign-in', async ({ page }) => {
  await page.goto('/google?google=ok')
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('access_token'))).toBeNull()
})

test('deleting the account goes by Google, and the account is gone', async ({ page }) => {
  const email = `e2e-leaves-${Date.now()}@liftjack.local`
  await signIn(page, email)
  const token = await page.evaluate(() => localStorage.getItem('access_token'))
  const headers = { Authorization: `Bearer ${token}` }
  await page.request.put('/api/v1/settings', { headers, data: { onboarded: true } })
  // The ticket of the sign-in above would do, so it goes first.
  await page.context().clearCookies()
  await page.goto('/settings')
  await page.getByRole('button', { name: /^Delete account/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Delete account?' })
  await expect(sheet.getByRole('button', { name: 'Delete account' })).toBeDisabled()
  expect((await page.request.delete('/api/v1/me', { headers })).status()).toBe(403)

  // Where the sheet's button leads, as this person.
  await page.goto(`/api/v1/auth/google/start?to=delete&as=${encodeURIComponent(email)}`)
  await expect(page).toHaveURL(/\/settings\?google=ok$/)
  await sheet.getByRole('button', { name: 'Delete account' }).click()
  await expect(page).toHaveURL(/\/login$/, { timeout: 20000 })
  expect((await page.request.get('/api/v1/me', { headers })).status()).toBe(401)
})
