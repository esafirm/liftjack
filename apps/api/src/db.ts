/** A value SQLite takes and gives. */
export type SqlValue = string | number | null | Uint8Array
export type Row = Record<string, SqlValue>

/**
 * The database as the stores see it: synchronous, like the one connection the Go server had.
 * A Durable Object's SQLite and Node's (the tests) both fit it.
 */
export interface Db {
  all<T = Row>(sql: string, ...params: SqlValue[]): T[]
  /** The first row, or undefined. */
  get<T = Row>(sql: string, ...params: SqlValue[]): T | undefined
  /** Runs one write. `id` is the last inserted row's, only meaningful after an INSERT. */
  run(sql: string, ...params: SqlValue[]): { changes: number; id: number }
  /** All or nothing. `fn` must not be async. Nested calls join the outer transaction. */
  tx<T>(fn: () => T): T
  /** Several statements with no parameters, for the schema. */
  script(sql: string): void
}

export function durableDb(storage: DurableObjectStorage): Db {
  const { sql } = storage
  let depth = 0
  const bind = (params: SqlValue[]) =>
    params.map((p) => (p instanceof Uint8Array ? p.slice().buffer : p)) as SqlStorageValue[]
  return {
    all: <T>(q: string, ...p: SqlValue[]) => sql.exec(q, ...bind(p)).toArray() as T[],
    get: <T>(q: string, ...p: SqlValue[]) => sql.exec(q, ...bind(p)).toArray()[0] as T | undefined,
    run(q, ...p) {
      sql.exec(q, ...bind(p)).toArray()
      const r = sql.exec('SELECT changes() AS changes, last_insert_rowid() AS id').one()
      return { changes: Number(r.changes), id: Number(r.id) }
    },
    tx(fn) {
      if (depth > 0) return fn()
      depth++
      try {
        return storage.transactionSync(fn)
      } finally {
        depth--
      }
    },
    script(q) {
      sql.exec(q).toArray()
    },
  }
}

const message = (err: unknown) => (err instanceof Error ? err.message : String(err))
export const isUniqueViolation = (err: unknown) => /UNIQUE constraint failed|PRIMARY KEY constraint/i.test(message(err))
export const isForeignKeyViolation = (err: unknown) => /FOREIGN KEY constraint failed/i.test(message(err))

/** `?, ?, ?` for an IN list. SQLite in a Durable Object takes 100 parameters per query: chunk longer lists. */
export const marks = (n: number) => Array(n).fill('?').join(', ')
export const MAX_PARAMS = 100
export function chunks<T>(list: readonly T[], size = MAX_PARAMS - 10): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}
