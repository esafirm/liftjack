import { request } from '@playwright/test'
import { mkdirSync } from 'fs'
import path from 'path'
import { API_BASE } from './config'

const READY_TIMEOUT_MS = 120_000

// Waits until the server answers, which it does once its exercises are in.
export default async function globalSetup(): Promise<void> {
  mkdirSync(path.join(__dirname, '.auth'), { recursive: true })
  const api = await request.newContext()
  const deadline = Date.now() + READY_TIMEOUT_MS
  try {
    while (!(await api.get(`${API_BASE}/info`).then((r) => r.ok(), () => false))) {
      if (Date.now() > deadline) throw new Error(`[globalSetup] no answer from ${API_BASE} in ${READY_TIMEOUT_MS / 1000}s`)
      await new Promise((r) => setTimeout(r, 1000))
    }
  } finally {
    await api.dispose()
  }
}
