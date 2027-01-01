import type { Context } from 'hono'
import { ApiError, sentence, type CodeId, type Params } from './errors.ts'

/**
 * Request bodies, read by the rules the Go server had: a missing or null field is its zero value
 * ('' 0 false []), a wrong type is a 400, a broken rule a 422 that lists every violation.
 */
type Common = {
  /** Undefined when missing or null, and no rule runs then (a Go pointer). */
  optional?: boolean
  /** The zero value passes every rule (Go's omitempty). */
  omitempty?: boolean
  /** The zero value fails. */
  required?: boolean
}
export type Text = Common & { kind: 'text'; email?: boolean; min?: number; max?: number; oneof?: readonly string[] }
export type Num = Common & { kind: 'number' | 'int'; gte?: number; gt?: number; lte?: number }
export type Bool = Common & { kind: 'bool' }
export type List = Common & { kind: 'list'; of: Field; max?: number }
export type Obj = Common & { kind: 'object'; fields: Record<string, Field> }
export type Field = Text | Num | Bool | List | Obj

export const text = <O extends Omit<Text, 'kind'>>(o: O = {} as O) => ({ kind: 'text' as const, ...o })
export const number = <O extends Omit<Num, 'kind'>>(o: O = {} as O) => ({ kind: 'number' as const, ...o })
export const int = <O extends Omit<Num, 'kind'>>(o: O = {} as O) => ({ kind: 'int' as const, ...o })
export const bool = <O extends Omit<Bool, 'kind'>>(o: O = {} as O) => ({ kind: 'bool' as const, ...o })
export const list = <F extends Field, O extends Omit<List, 'kind' | 'of'>>(of: F, o: O = {} as O) => ({ kind: 'list' as const, of, ...o })
export const object = <F extends Record<string, Field>, O extends Common>(fields: F, o: O = {} as O) => ({ kind: 'object' as const, fields, ...o })

type Base<F> = F extends { kind: 'text' } ? string
  : F extends { kind: 'number' | 'int' } ? number
  : F extends { kind: 'bool' } ? boolean
  : F extends { kind: 'list'; of: infer O } ? Value<O>[]
  : F extends { kind: 'object'; fields: infer R } ? { [K in keyof R]: Value<R[K]> }
  : never
export type Value<F> = F extends { optional: true } ? Base<F> | undefined : Base<F>

export type Violation = { code: CodeId; params?: Params }

const NAMES = { text: 'NOT_TEXT', number: 'NOT_A_NUMBER', int: 'NOT_A_NUMBER', bool: 'NOT_TRUE_OR_FALSE', list: 'NOT_A_LIST', object: 'NOT_AN_OBJECT' } as const

function decode(f: Field, v: unknown, path: string): unknown {
  const wrong = () => (path ? new ApiError(NAMES[f.kind], { field: path }) : new ApiError('BODY_WRONG_TYPE'))
  if (v === undefined || v === null) {
    if (f.optional) return undefined
    if (f.kind === 'text') return ''
    if (f.kind === 'bool') return false
    if (f.kind === 'list') return []
    if (f.kind === 'object') return decode(f, {}, path)
    return 0
  }
  switch (f.kind) {
    case 'text':
      if (typeof v !== 'string') throw wrong()
      return v
    case 'bool':
      if (typeof v !== 'boolean') throw wrong()
      return v
    case 'int':
      if (typeof v !== 'number' || !Number.isSafeInteger(v)) throw wrong()
      return v
    case 'number':
      // JSON.parse reads 1e999 as Infinity.
      if (typeof v !== 'number' || !Number.isFinite(v)) throw wrong()
      return v
    case 'list':
      if (!Array.isArray(v)) throw wrong()
      return v.map((x, i) => decode(f.of, x, path ? `${path}.${i}` : String(i)))
    case 'object': {
      if (typeof v !== 'object' || Array.isArray(v)) throw wrong()
      const given = v as Record<string, unknown>
      return Object.fromEntries(
        Object.entries(f.fields).map(([k, of]) => [k, decode(of, Object.hasOwn(given, k) ? given[k] : undefined, path ? `${path}.${k}` : k)]),
      )
    }
  }
}

const EMAIL = /^[^\s@"(),:;<>[\\\]]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i

function check(f: Field, v: unknown, field: string, out: Violation[]) {
  if (v === undefined) return
  const zero = v === '' || v === 0 || v === false
  const fail = (code: CodeId, params: Params = {}) => out.push({ code, params: { field, ...params } })
  if (zero && f.omitempty) return
  // Go's validator stops at the first broken rule of a field.
  if (f.required && (zero || (f.kind === 'list' && (v as unknown[]).length === 0))) return fail('REQUIRED')
  switch (f.kind) {
    case 'text': {
      const s = v as string
      const length = [...s].length
      if (f.email && !EMAIL.test(s)) return fail('INVALID_EMAIL')
      if (f.min !== undefined && length < f.min) return fail('TOO_SHORT', { min: f.min })
      if (f.max !== undefined && length > f.max) return fail('TOO_LONG', { max: f.max })
      if (f.oneof && !f.oneof.includes(s)) return fail('NOT_AN_OPTION', { options: f.oneof.join(', ') })
      return
    }
    case 'number':
    case 'int': {
      const n = v as number
      if (f.gte !== undefined && n < f.gte) return fail('BELOW_MINIMUM', { min: f.gte })
      if (f.gt !== undefined && n <= f.gt) return fail('NOT_ABOVE_MINIMUM', { min: f.gt })
      if (f.lte !== undefined && n > f.lte) return fail('ABOVE_MAXIMUM', { max: f.lte })
      return
    }
    case 'list': {
      const items = v as unknown[]
      if (f.max !== undefined && items.length > f.max) return fail('TOO_MANY_ITEMS', { max: f.max })
      for (const item of items) check(f.of, item, field, out)
      return
    }
    case 'object':
      for (const [k, of] of Object.entries(f.fields)) check(of, (v as Record<string, unknown>)[k], k, out)
  }
}

/** The 422 (or `as`) that lists `violations`. */
export const invalid = (violations: Violation[], as: CodeId = 'VALIDATION_FAILED') =>
  new ApiError(as, { violations }, { message: violations.map((v) => sentence(v.code, v.params)).join(' ') })

/** Reads `value` as `schema`. `extra` adds rules that span fields. */
export function parse<F extends Obj>(schema: F, value: unknown, extra?: (v: Value<F>, out: Violation[]) => void): Value<F> {
  const decoded = decode(schema, value, '') as Value<F>
  const out: Violation[] = []
  check(schema, decoded, '', out)
  extra?.(decoded, out)
  if (out.length) throw invalid(out)
  return decoded
}

export async function bodyOf<F extends Obj>(c: Context, schema: F, extra?: (v: Value<F>, out: Violation[]) => void): Promise<Value<F>> {
  const raw = await c.req.text()
  if (!raw.trim()) throw new ApiError('BODY_EMPTY')
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new ApiError('BODY_NOT_JSON')
  }
  return parse(schema, value, extra)
}

/** A route's numeric id, or the code's 400. */
export function idOf(c: Context, name = 'id', code: CodeId = 'INVALID_ID'): number {
  const raw = c.req.param(name) ?? ''
  const id = Number(raw)
  if (!/^[+-]?\d+$/.test(raw) || !Number.isSafeInteger(id)) throw new ApiError(code)
  return id
}
