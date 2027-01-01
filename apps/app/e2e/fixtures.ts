import { test as base, expect } from '@playwright/test'
import { writeFileSync } from 'fs'
import path from 'path'
import { newSession, storageStateOf } from './signIn'

export type WorkerAuth = { token: string; email: string }

// One new account per worker, so the specs of one never see the rows of another. Files on the same worker
// share it, so no test may assume its file's seed is the account's only data.
export const test = base.extend<object, { workerAuth: WorkerAuth }>({
  workerAuth: [async ({ playwright }, use, workerInfo) => {
    const email = `e2e-w${workerInfo.parallelIndex}-${Date.now()}@liftjack.local`
    const api = await playwright.request.newContext()
    const session = await newSession(api, email)
    await api.dispose()
    writeFileSync(path.join(__dirname, `.auth/worker-${workerInfo.parallelIndex}.json`), JSON.stringify(storageStateOf(session)))
    await use({ token: session.token, email })
  }, { scope: 'worker' }],

  storageState: async ({ workerAuth }, use, workerInfo) => {
    void workerAuth // signs the worker in first
    await use(path.join(__dirname, `.auth/worker-${workerInfo.parallelIndex}.json`))
  },
})

export { expect }
