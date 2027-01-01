import type { Hono } from 'hono'
import type { Db } from './db.ts'

export type Config = {
  /** Signs the tokens. At least 32 characters. */
  jwtSecret: string
  /** Seconds an access token lasts. */
  jwtExpiry: number
  registration: 'open' | 'first-user' | 'closed'
  demoMode: boolean
  inviteCode: string
  termsUrl: string
  privacyUrl: string
  /** The OAuth client of Google's console. Sign in with Google is off unless both are set. */
  googleClientId: string
  googleClientSecret: string
  version: string
}

/** What handlers and stores work with. Nothing else is global, so a test has its own of each. */
export type Ctx = {
  db: Db
  config: Config
  now: () => Date
  /** The internet (the food database), so a test can answer for it. */
  fetch: typeof fetch
}

export type AppEnv = { Variables: { uid: number; email: string } }
export type App = Hono<AppEnv>
