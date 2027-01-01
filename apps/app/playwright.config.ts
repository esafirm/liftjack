import { defineConfig, devices } from '@playwright/test'
import { BASE_URL } from './e2e/config'

// Runs against `wrangler dev` with a build of the web app: docs/guides/testing-and-ci.md.
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/globalSetup.ts',
  // Parallel by file, not by test: a file's tests run in order in one worker and share its
  // beforeAll seed, so tests within a file may build on each other. Files share nothing but
  // the read-only exercise catalogue: each worker has its own account (e2e/fixtures.ts).
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Locally one, because the machine is shared: pass --workers=6 to opt in.
  workers: process.env.CI ? 4 : 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    locale: 'en-US',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    // storageState is supplied per-worker by e2e/fixtures.ts (logged-in specs).
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Chromium-only flags (WebKit fails to launch with them): a synthetic camera for the
        // scanner tests, granted without a prompt.
        launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
      },
    },
    {
      // Runs ONLY @mobile-tagged tests: the flows where the phone viewport itself is under
      // test, plus a critical smoke. Chromium runs the full suite.
      name: 'mobile',
      use: { ...devices['iPhone 14'] },
      grep: /@mobile/,
    },
  ],
})
