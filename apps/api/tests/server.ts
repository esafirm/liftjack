import { DatabaseSync } from 'node:sqlite'
import { createApp } from '../src/app.ts'
import { seedCatalog } from '../src/catalog.ts'
import type { Config, Ctx } from '../src/context.ts'
import type { Db, SqlValue } from '../src/db.ts'
import { migrate } from '../src/schema.ts'

export function nodeDb(path = ':memory:'): Db {
  const sqlite = new DatabaseSync(path)
  sqlite.exec('PRAGMA foreign_keys = ON')
  let depth = 0
  // A Durable Object takes 100 parameters per query, so a test must not pass with more.
  const few = (p: SqlValue[]) => {
    if (p.length > 100) throw new Error(`${p.length} parameters: a Durable Object takes 100`)
    return p
  }
  return {
    all: <T>(q: string, ...p: SqlValue[]) => sqlite.prepare(q).all(...few(p)) as T[],
    get: <T>(q: string, ...p: SqlValue[]) => sqlite.prepare(q).get(...few(p)) as T | undefined,
    run(q, ...p) {
      const r = sqlite.prepare(q).run(...few(p))
      return { changes: Number(r.changes), id: Number(r.lastInsertRowid) }
    },
    tx(fn) {
      if (depth > 0) return fn()
      depth++
      sqlite.exec('BEGIN')
      try {
        const v = fn()
        sqlite.exec('COMMIT')
        return v
      } catch (err) {
        sqlite.exec('ROLLBACK')
        throw err
      } finally {
        depth--
      }
    },
    script: (q) => sqlite.exec(q),
  }
}

export type Answer = { status: number; body: any; data: any; headers: Headers }

/** A server of its own: an empty database with the catalog, a clock a test moves, no internet. */
export function server(options: { config?: Partial<Config>; now?: string; fetch?: typeof fetch } = {}) {
  let now = new Date(options.now ?? '2026-12-16T12:00:00Z')
  const ctx: Ctx = {
    db: nodeDb(),
    now: () => now,
    fetch: options.fetch ?? (async () => { throw new Error('no internet in tests') }),
    config: {
      jwtSecret: 'a-test-secret-of-at-least-32-characters', jwtExpiry: 3600, registration: 'open', demoMode: false,
      inviteCode: '', termsUrl: '', privacyUrl: '', googleClientId: '', googleClientSecret: '', version: 'test', ...options.config,
    },
  }
  migrate(ctx.db)
  seedCatalog(ctx.db)
  const app = createApp(ctx)

  async function call(method: string, path: string, body?: unknown, token?: string, headers: Record<string, string> = {}): Promise<Answer> {
    const raw = body instanceof FormData || body instanceof Uint8Array || typeof body === 'string'
    const res = await app.request(`/api/v1${path}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
    })
    const text = await res.text()
    let json: any
    try {
      json = JSON.parse(text)
    } catch {
      json = text
    }
    return { status: res.status, body: json, data: json?.data, headers: res.headers }
  }

  let users = 0
  /**
   * An account put straight into the database, with a token for it: a route's tests don't wait for
   * password hashing or depend on the auth routes.
   */
  async function user(email = `user${++users}@example.com`) {
    const { newSession } = await import('../src/token.ts')
    const { id } = ctx.db.run('INSERT INTO users (email, password_hash) VALUES (?, ?)', email, 'none')
    ctx.db.run('INSERT INTO user_settings (user_id) VALUES (?)', id)
    const { access } = newSession(ctx, { id, email, tokenVersion: 1 })
    const as = (method: string) => (path: string, body?: unknown, headers?: Record<string, string>) => call(method, path, body, access, headers)
    return { id, email, token: access, get: as('GET'), post: as('POST'), put: as('PUT'), patch: as('PATCH'), delete: as('DELETE') }
  }

  /** A catalog exercise for a test that only needs one. */
  function exercise(name: string, fields: { muscle_group?: string; category?: string; equipment?: string; tracking_type?: string } = {}) {
    return ctx.db.run(
      'INSERT INTO exercises (name, slug, muscle_group, category, equipment, tracking_type) VALUES (?, ?, ?, ?, ?, ?)',
      name, `test-${name.toLowerCase().replace(/\W+/g, '-')}`, fields.muscle_group ?? 'chest', fields.category ?? 'strength', fields.equipment ?? 'barbell', fields.tracking_type ?? 'weight_reps',
    ).id
  }

  return { ctx, app, call, user, exercise, setNow: (at: string) => { now = new Date(at) } }
}
