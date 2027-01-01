import { createHash } from 'node:crypto'
import { ApiError } from '../errors.ts'
import { decode, delimiterOf, records } from './csv.ts'
import { OrderSeen, parseOffset, parseWhen, type DateOrder, type When } from './when.ts'

/**
 * Reads a workout history CSV with one row per set, in one of two layouts, into one neutral shape.
 * `set_rows` is Liftjack's own export and any file with its columns.
 */
export type Format = 'set_rows' | 'typed_set_rows'
export type Unit = 'kg' | 'lb'

/** Something the importer changed or could not read. Clients word the codes, `detail` names the first one. */
export type Warning = { code: WarningCode; count: number; detail?: string }
export type WarningCode =
  | 'set_type_flattened' | 'unreadable_value' | 'row_skipped' | 'workout_too_large' | 'workout_unreadable_date' | 'workout_date_out_of_range'

export class Warnings {
  readonly list: Warning[] = []
  /** Repeats of a code share one warning, except that each set type has its own. */
  add(code: WarningCode, detail: string) {
    const same = this.list.find((w) => w.code === code && (code !== 'set_type_flattened' || w.detail === detail))
    if (same) same.count++
    else this.list.push({ code, count: 1, ...(detail ? { detail } : {}) })
  }
}

export type SetRow = {
  /** In the file's unit. */
  weight: number
  reps: number
  /** meters */
  distance: number
  seconds: number
  rpe: number
  warmup: boolean
}
export type Exercise = {
  name: string
  notes: string
  /** The group within its workout, counting from 1. 0 is none. */
  superset: number
  /** The file's word for how it is tracked, unchecked. '' when it says nothing. */
  trackingType: string
  sets: SetRow[]
}
/** `wall` is the clock the file wrote, read in the account's zone later unless the file named an offset. */
export type Workout = When & { title: string; duration: number; notes: string; exercises: Exercise[] }

export type ImportFile = {
  format: Format
  /** Set when a header names it, else the caller must ask. */
  unit: Unit | ''
  /** Every short date fits both orders and nobody named one. Read month first, for a preview only. */
  needsDateOrder: boolean
  workouts: Workout[]
  warnings: Warnings
}

const DAY = 86_400_000
const MAX_COLUMNS = 64
const MAX_LINE = 64 << 10
/** Real rows have the header's fields and a few commas inside quoted notes. */
const MAX_LINE_DELIMITERS = 256
export const MAX_EXERCISE_NAMES = 2000
export const MAX_WORKOUTS = 20_000
const MAX_REPS = 100_000
const MAX_WEIGHT = 100_000
const MAX_WORKOUT_SECONDS = 10 * 24 * 3600
// What POST /workouts allows a set.
const MAX_SET_SECONDS = 86_400
const MAX_SET_METERS = 1_000_000
const MAX_RPE = 10

/** `YYYY-MM-DDTHH:MM:SS` of a wall clock. */
export const wallText = (wall: number) => new Date(wall).toISOString().slice(0, 19)

/**
 * Names the workout across imports. Built from what the file says and not from the zone it is read
 * in, so importing again with another zone finds the first import.
 */
export const keyOf = (format: Format, w: Workout) => createHash('sha256').update(`${format}|${wallText(w.wall)}|${w.title}`).digest('hex')

export const setCount = (w: Workout) => w.exercises.reduce((n, e) => n + e.sets.length, 0)

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i
const plain = (s: string) => (NUMBER.test(s) && Number.isFinite(Number(s)) ? Number(s) : undefined)

/**
 * A decimal in the file's own notation: a lone comma is a decimal comma, and with both a comma and a
 * dot the last one is the decimal one. Rounded to 6 places, which drops the noise of floats
 * (59.99999999999999) before any limit is checked. Undefined when it can't be read or is negative.
 */
export function parseNumber(s: string): number | undefined {
  if (!s) return 0
  let text = s
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(s)) text = s.replaceAll('.', '').replace(',', '.')
  else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(s)) text = s.replaceAll(',', '')
  else if (/^[^.,]*,[^.,]*$/.test(s)) text = s.replace(',', '.')
  const n = plain(text)
  if (n === undefined) return
  const rounded = Math.round(n * 1e6) / 1e6
  return rounded < 0 ? undefined : Math.abs(rounded)
}

/** Seconds of "1h 5m", "1h 5m 30s", "01:02:00", "62:10" (minutes:seconds) or plain seconds. 0 for ''. */
export function parseDuration(raw: string): number | undefined {
  const s = raw.trim().toLowerCase().replace(/(\d),(\d)/g, '$1.$2')
  if (!s) return 0
  if (s.includes(':')) {
    const parts = s.split(':').map((p) => plain(p.trim()))
    if (parts.length > 3) return
    let total = 0
    for (const p of parts) {
      if (p === undefined || p < 0) return
      total = total * 60 + p
    }
    return Math.round(total)
  }
  const seconds = plain(s)
  if (seconds !== undefined) return seconds < 0 ? undefined : Math.round(seconds)
  const compact = s.replaceAll(' ', '')
  if (!/^((\d+\.?\d*|\.\d+)[hms])+$/.test(compact)) return
  let total = 0
  for (const [, n, unit] of compact.matchAll(/([\d.]+)([hms])/g)) total += Number(n) * { h: 3600, m: 60, s: 1 }[unit as 'h' | 'm' | 's']
  return Math.round(total)
}

/**
 * Undoes the guard Liftjack's CSV writer puts on a text a spreadsheet would run as a formula: one
 * apostrophe, also in front of a text that already starts with some.
 */
export const unguard = (s: string) => (/^'+[=+\-@\t\r]/.test(s) ? s.slice(1) : s)

const METERS: Record<string, number> = { distance_km: 1000, distance_miles: 1609.344 }

function readColumns(header: readonly string[]) {
  /** The column of the first of `names` the header has, or -1. */
  const at = (...names: string[]) => {
    for (const name of names) {
      const i = header.indexOf(name)
      if (i >= 0) return i
    }
    return -1
  }
  const has = (...names: string[]) => names.every((n) => at(n) >= 0)
  const weightIn = (kg: string[], lb: string[], unknown: string[]): { weight: number; unit: Unit | '' } => {
    if (at(...kg) >= 0) return { weight: at(...kg), unit: 'kg' }
    if (at(...lb) >= 0) return { weight: at(...lb), unit: 'lb' }
    return { weight: at(...unknown), unit: '' }
  }
  if (has('workout name', 'exercise name', 'date')) {
    /**
     * Written by a Liftjack that has these columns. Only such a file gets what that writer adds: the
     * guard on text, rows for an empty exercise or workout, and the columns below.
     */
    const lyftr = at('utc offset', 'tracking type') >= 0
    const own = (name: string) => (lyftr ? at(name) : -1)
    return {
      format: 'set_rows' as const, lyftr,
      date: at('date'), title: at('workout name'), duration: at('duration'), end: -1,
      exercise: at('exercise name'), setOrder: at('set order'), setType: -1,
      notes: at('notes'), workoutNotes: at('workout notes'), reps: at('reps'), rpe: at('rpe'), seconds: at('seconds'),
      superset: own('superset'), trackingType: own('tracking type'), exactDuration: own('duration (s)'), utcOffset: own('utc offset'),
      ...weightIn(['weight (kg)'], ['weight (lb)', 'weight (lbs)'], ['weight']),
      distance: at('distance (meters)', 'distance (m)', 'distance'), meters: 1,
    }
  }
  if (has('title', 'start_time', 'exercise_title')) {
    const distance = at('distance_meters', 'distance_km', 'distance_miles')
    return {
      format: 'typed_set_rows' as const, lyftr: false,
      date: at('start_time'), title: at('title'), duration: -1, end: at('end_time'),
      exercise: at('exercise_title'), setOrder: at('set_index'), setType: at('set_type'),
      notes: at('exercise_notes'), workoutNotes: at('description'), reps: at('reps'), rpe: at('rpe'), seconds: at('duration_seconds'),
      superset: at('superset_id'), trackingType: -1, exactDuration: -1, utcOffset: -1,
      ...weightIn(['weight_kg'], ['weight_lbs', 'weight_lb'], []),
      distance, meters: METERS[header[distance] ?? ''] ?? 1,
    }
  }
  throw new ApiError('IMPORT_FORMAT_UNKNOWN')
}

/** Refuses a file before it is split into fields: one line of commas would become millions of strings. */
function checkLines(text: string, delimiter: string) {
  const delim = delimiter.charCodeAt(0)
  let start = 0, found = 0
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    if (c === 10) {
      start = i + 1
      found = 0
    } else if ((c === delim && ++found > MAX_LINE_DELIMITERS) || i - start >= MAX_LINE) {
      throw new ApiError('IMPORT_FILE_TOO_COMPLEX')
    }
  }
}

const cell = (row: readonly string[], i: number) => row[i]?.trim() ?? ''

/** A set type Liftjack can't keep, in our own words: a file may spell it "d", "f" or "amrap". */
const flattened = (type: string) => (/^d(ropset)?$/.test(type) ? 'dropset' : /^f(ailure)?$/.test(type) ? 'failure' : 'other')

type Block = Exercise & {
  supersetId: string
  /** An exercise a Liftjack export wrote without sets: a row after it names another one, even by the same name. */
  held: boolean
  /** Has a working set. */
  worked: boolean
}

/**
 * Reads a whole export. Rows it can't use are skipped and counted in the warnings. `order` is used
 * only when the file's own dates don't settle how they read.
 */
export function parseFile(data: Uint8Array, order: DateOrder | undefined, now: Date): ImportFile {
  const text = decode(data)
  if (!text.trim()) throw new ApiError('IMPORT_FILE_EMPTY')
  const delimiter = delimiterOf(text)
  checkLines(text, delimiter)

  // Twice over the file: a date near its end can settle how the first one reads.
  const dates = records(text, delimiter)
  const header = (dates.next().value as string[]).map((h) => h.replace(/^\ufeff/, '').trim().toLowerCase())
  if (header.length > MAX_COLUMNS) throw new ApiError('IMPORT_FILE_TOO_COMPLEX')
  const cols = readColumns(header)
  const tooLong = (row: string[]) => row.length > header.length + 8
  const seen = new OrderSeen()
  for (const row of dates) if (!tooLong(row)) seen.add(cell(row, cols.date))
  if (seen.conflict) throw new ApiError('IMPORT_DATE_ORDER_CONFLICT')
  const dateOrder = seen.order ?? order

  const warnings = new Warnings()
  const words = (row: string[], i: number) => (cols.lyftr ? unguard(cell(row, i)) : cell(row, i))
  // A name is kept once, however many rows repeat it.
  const names = new Map<string, string>()
  const workouts = new Map<string, Workout & { blocks: Block[] }>()
  const latest = now.getTime() + DAY
  let lastDate: string | undefined
  let lastWhen: When | undefined

  const rows = records(text, delimiter)
  rows.next()
  let line = 1
  for (const row of rows) {
    line++
    if (tooLong(row)) {
      warnings.add('row_skipped', `line ${line}`)
      continue
    }
    const date = cell(row, cols.date)
    let title = words(row, cols.title)
    const named = words(row, cols.exercise)
    if (!date && !title && !named) continue
    const setOrder = cell(row, cols.setOrder).toLowerCase()
    if (setOrder === 'rest timer') continue
    // With no exercise it stands for a workout that has none, else for an exercise without sets.
    const placeholder = cols.lyftr && !setOrder && [cols.weight, cols.reps, cols.distance, cols.seconds, cols.rpe].every((i) => !cell(row, i))
    if (!named && !placeholder) continue

    if (date !== lastDate) {
      lastDate = date
      lastWhen = parseWhen(date, dateOrder)
    }
    if (!lastWhen) {
      warnings.add('workout_unreadable_date', date)
      continue
    }
    const { wall } = lastWhen
    // A wall clock can be a day ahead of ours.
    if (wall < 0 || wall > latest) {
      warnings.add('workout_date_out_of_range', date)
      continue
    }
    title ||= 'Workout'
    const name = names.get(named) ?? named
    if (named) names.set(name, name)
    if (names.size > MAX_EXERCISE_NAMES) throw new ApiError('IMPORT_FILE_TOO_COMPLEX')

    const id = `${wall}\0${title}`
    let w = workouts.get(id)
    if (!w) {
      if (workouts.size >= MAX_WORKOUTS) throw new ApiError('IMPORT_FILE_TOO_COMPLEX')
      w = { title, wall, offset: lastWhen.offset ?? parseOffset(cell(row, cols.utcOffset)), duration: durationOf(row, wall), notes: '', exercises: [], blocks: [] }
      workouts.set(id, w)
    }
    w.notes ||= words(row, cols.workoutNotes)
    if (!name) continue

    const supersetId = cell(row, cols.superset)
    let block = w.blocks.at(-1)
    // Liftjack numbers working sets from 1, so a "1" after a working set is the next exercise even under
    // the same name. A warm-up may sit anywhere in an exercise, so it never starts one.
    const joins = block?.name === name &&
      (!cols.lyftr || (!(setOrder === '1' && block.worked) && !placeholder && !block.held && supersetId === block.supersetId))
    if (!block || !joins) {
      block = { name, notes: '', superset: 0, trackingType: cell(row, cols.trackingType).toLowerCase(), sets: [], supersetId, held: placeholder, worked: false }
      w.blocks.push(block)
    }
    block.notes ||= words(row, cols.notes)
    if (placeholder) continue

    /** The value, or 0 and a warning when it can't be read or is over what a set may have. */
    const within = (field: string, value: number | undefined, max: number) => {
      if (value !== undefined && value <= max) return value
      warnings.add('unreadable_value', `${field}: line ${line}`)
      return 0
    }
    const meters = parseNumber(cell(row, cols.distance))
    const set: SetRow = {
      weight: within('weight', parseNumber(cell(row, cols.weight)), MAX_WEIGHT),
      reps: Math.round(within('reps', parseNumber(cell(row, cols.reps)), MAX_REPS)),
      distance: within('distance', meters === undefined ? undefined : Math.round(meters * cols.meters * 100) / 100, MAX_SET_METERS),
      seconds: within('seconds', parseDuration(cell(row, cols.seconds)), MAX_SET_SECONDS),
      rpe: within('rpe', parseNumber(cell(row, cols.rpe)), MAX_RPE),
      warmup: false,
    }
    const setType = cell(row, cols.setType).toLowerCase()
    if (setOrder === 'w' || setType === 'warmup') set.warmup = true
    else if (cols.setType >= 0) {
      if (setType && setType !== 'normal') warnings.add('set_type_flattened', flattened(setType))
    } else if (setOrder && !/^[+-]?\d+$/.test(setOrder)) warnings.add('set_type_flattened', flattened(setOrder))
    block.sets.push(set)
    block.worked ||= !set.warmup
  }

  function durationOf(row: string[], wall: number): number {
    const exact = cell(row, cols.exactDuration)
    const seconds = exact ? parseDuration(exact) : undefined
    if (seconds !== undefined && seconds <= MAX_WORKOUT_SECONDS) return seconds
    if (cols.duration >= 0) {
      const written = cell(row, cols.duration)
      const read = parseDuration(written)
      if (read !== undefined && read <= MAX_WORKOUT_SECONDS) return read
      warnings.add('unreadable_value', `duration: ${written}`)
      return 0
    }
    const end = parseWhen(cell(row, cols.end), dateOrder)
    const length = end ? (end.wall - wall) / 1000 : 0
    return length > 0 && length <= MAX_WORKOUT_SECONDS ? length : 0
  }

  if (!workouts.size) throw new ApiError('IMPORT_FILE_EMPTY')
  return {
    format: cols.format, unit: cols.unit, needsDateOrder: seen.either && !order, warnings,
    workouts: [...workouts.values()].map(({ blocks, ...w }) => ({ ...w, exercises: grouped(blocks) })),
  }
}

/** The exercises, with the file's superset ids as 1, 2, .. An id that comes back after a gap is another group. */
function grouped(blocks: readonly Block[]): Exercise[] {
  let group = 0
  let before = ''
  return blocks.map(({ name, notes, trackingType, sets, supersetId }) => {
    if (supersetId && supersetId !== before) group++
    before = supersetId
    return { name, notes, trackingType, sets, superset: supersetId ? group : 0 }
  })
}
