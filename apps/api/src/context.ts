import type { Hono } from 'hono'
import type { Db } from './db.ts'

export type Config = {
  /** Signs the tokens. At least 32 characters. */
  jwtSecret: string
  /** Seconds an access token lasts. */
  jwtExpiry: number
  registration: 'open' | 'first-user' | 'closed'
  /** The site that asks Google for us, such as https://example.com. This server is on one of its subdomains. */
  signInSite: string
  /** On localhost only: signs in without Google, as the demo account or as `?as=` says. */
  devSignIn: boolean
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
