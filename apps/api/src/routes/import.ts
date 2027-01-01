import type { Context } from 'hono'
import type { App, AppEnv, Ctx } from '../context.ts'
import { isForeignKeyViolation } from '../db.ts'
import { ApiError } from '../errors.ts'
import { guessNew, Matcher, type Guess, type Match } from '../importer/match.ts'
import { keyOf, parseFile, setCount, wallText, type ImportFile, type Unit, type Workout } from '../importer/parse.ts'
import type { DateOrder } from '../importer/when.ts'
import { batches, customFor, Held, importCandidates, storeWorkouts, type ReadyWorkout } from '../stores/import.ts'
import { TRACKING_TYPES } from '../stores/tracking-type.ts'
import { resolveExercises } from '../stores/workouts.ts'
import { isZone, zoneOf } from '../time.ts'

const MAX_FILE = 20 << 20
const MAX_WORKOUT_SETS = 500
/** One factor for the whole server and the app, so an export and an import give back the same number. */
const LBS_PER_KG = 2.20462
const MAX_MONTHS = 240
const invalidOptions = () => new ApiError('IMPORT_OPTIONS_INVALID')

type Options = {
  unit: Unit | ''
  timezone: string
  dateOrder?: DateOrder
  mapping: [name: string, choice: unknown][]
}
type NewExercise = { muscle_group: string; category: string; equipment: string; tracking_type: string }
type Choice = { id: number } | { create: NewExercise }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
function textOf(from: Record<string, unknown>, key: string): string {
  const v = from[key] ?? ''
  if (typeof v !== 'string') throw invalidOptions()
  return v
}

function readOptions(raw: File | string | null): Options {
  let given: unknown = {}
  if (typeof raw === 'string' && raw.trim()) {
    try {
      given = JSON.parse(raw) ?? {}
    } catch {
      throw invalidOptions()
    }
  }
  if (!isObject(given)) throw invalidOptions()
  const order = textOf(given, 'date_order')
  const mapping = given.mapping ?? {}
  if (!['', 'dmy', 'mdy'].includes(order) || !isObject(mapping)) throw invalidOptions()
  const unit = { '': '', kg: 'kg', lb: 'lb', lbs: 'lb' }[textOf(given, 'unit').trim().toLowerCase()] as Unit | '' | undefined
  if (unit === undefined) throw invalidOptions()
  return { unit, timezone: textOf(given, 'timezone'), dateOrder: (order as DateOrder) || undefined, mapping: Object.entries(mapping) }
}

/** The upload of both routes: a multipart form with the `file` and, as JSON, the `options`. */
async function readUpload(ctx: Ctx, c: Context<AppEnv>): Promise<{ file: ImportFile; options: Options; unit: Unit | '' }> {
  if (!/^multipart\/form-data\s*;.*boundary=/i.test(c.req.header('Content-Type') ?? '')) throw new ApiError('IMPORT_FILE_MISSING')
  let form: FormData
  try {
    form = await c.req.raw.formData()
  } catch (err) {
    throw err instanceof ApiError ? err : new ApiError('BODY_UNREADABLE')
  }
  const upload = form.get('file') as File | string | null
  if (upload === null || typeof upload === 'string') throw new ApiError('IMPORT_FILE_MISSING')
  if (upload.size > MAX_FILE) throw new ApiError('IMPORT_FILE_TOO_LARGE')
  const options = readOptions(form.get('options') as File | string | null)
  const file = parseFile(new Uint8Array(await upload.arrayBuffer()), options.dateOrder, ctx.now())
  if (options.timezone && !isZone(options.timezone)) throw new ApiError('UNKNOWN_TIMEZONE', { timezone: options.timezone })
  return { file, options, unit: file.unit || options.unit }
}

/** What each clock time of a zone was in UTC. One formatter for a whole file, as making one is slow. */
function zoneClock(zone: string) {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  })
  const offsetAt = (ms: number) => {
    const part: Record<string, number> = {}
    for (const { type, value } of format.formatToParts(ms)) part[type] = Number(value)
    return Date.UTC(part.year!, part.month! - 1, part.day!, part.hour!, part.minute!, part.second!) - ms
  }
  /**
   * A time the clocks jump over in spring is read as an hour earlier or later, which keeps it on its
   * day, and one that comes twice in autumn is one of the two.
   */
  return (wall: number) => {
    const start = wall - offsetAt(wall - offsetAt(wall))
    return { start, offset: Math.trunc(offsetAt(start) / 60_000) }
  }
}

const truncate = (s: string, max: number) => (s.length <= max ? s : [...s].slice(0, max).join(''))

/** The file's workouts as they would be stored, each set's weight still in the file's unit. */
function readyWorkouts(ctx: Ctx, uid: number, file: ImportFile, timezone: string): ReadyWorkout[] {
  const clock = zoneClock(timezone || zoneOf(ctx, uid))
  return file.workouts.map((w) => ({
    ...w,
    // Of the title as the file has it, not as it is stored.
    key: keyOf(file.format, w),
    title: truncate(w.title, 200),
    notes: truncate(w.notes, 5000),
    ...(w.offset === undefined ? clock(w.wall) : { start: w.wall - w.offset * 60_000, offset: w.offset }),
  }))
}

/** Every month of the file with its workouts, the ones with none too. Empty for a span too long to draw (a stray 1970 row). */
function monthSeries(workouts: readonly Workout[], first: number, last: number) {
  const counts = new Map<string, number>()
  const month = (ms: number) => wallText(ms).slice(0, 7)
  for (const w of workouts) counts.set(month(w.wall), (counts.get(month(w.wall)) ?? 0) + 1)
  const from = new Date(first), to = new Date(last)
  const span = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth() + 1
  if (span > MAX_MONTHS) return []
  return Array.from({ length: span }, (_, i) => {
    const key = month(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i))
    return { month: key, workouts: counts.get(key) ?? 0 }
  })
}

/** What to do with each name, refusing anything but an id or `{ new: {..} }`. */
function readMapping(mapping: Options['mapping']): Map<string, Choice> {
  return new Map(mapping.map(([name, v]): [string, Choice] => {
    if (typeof v === 'number' && Number.isSafeInteger(v) && v > 0) return [name, { id: v }]
    if (!isObject(v) || !isObject(v.new)) throw invalidOptions()
    const made = v.new
    return [name, { create: {
      muscle_group: textOf(made, 'muscle_group'), category: textOf(made, 'category'), equipment: textOf(made, 'equipment'), tracking_type: textOf(made, 'tracking_type'),
    } }]
  }))
}

/**
 * The exercise each name of the file goes to, made where the person asked for a new one. All names
 * are settled first and everything is made in one transaction, so a refusal leaves nothing behind.
 */
function settleExercises(ctx: Ctx, uid: number, file: ImportFile, mapped: Map<string, Choice>): { ids: Map<string, number>; created: number } {
  const matcher = new Matcher(importCandidates(ctx, uid))
  const choices = new Map<string, Choice>()
  const unmapped = new Set<string>()
  /** How the file says an exercise is tracked, for a new one nobody gave a type. */
  const tracking = new Map<string, string>()
  for (const e of file.workouts.flatMap((w) => w.exercises)) {
    if (!tracking.has(e.name) && (TRACKING_TYPES as readonly string[]).includes(e.trackingType)) tracking.set(e.name, e.trackingType)
    if (choices.has(e.name) || unmapped.has(e.name)) continue
    const choice = mapped.get(e.name) ?? matcher.find(e.name)
    if (choice) choices.set(e.name, choice)
    else unmapped.add(e.name)
  }
  if (unmapped.size) throw new ApiError('IMPORT_EXERCISES_UNMAPPED', { count: unmapped.size, example: [...unmapped][0] })

  return ctx.db.tx(() => {
    const ids = new Map<string, number>()
    const existing = [...choices].flatMap(([name, choice]) => ('id' in choice ? [{ name, exercise_id: choice.id }] : []))
    // An id the app still holds of an exercise merged since goes to the one it was merged into.
    for (const e of resolveExercises(ctx, uid, existing)) ids.set(e.name, e.exercise_id)
    let created = 0
    for (const [name, choice] of choices) {
      if (!('create' in choice)) continue
      const made = customFor(ctx, uid, { ...choice.create, name: truncate(name, 100), tracking_type: choice.create.tracking_type || tracking.get(name) })
      ids.set(name, made.id)
      if (made.created) created++
    }
    return { ids, created }
  })
}

export function importRoutes(api: App, ctx: Ctx) {
  api.post('/import/preview', async (c) => {
    const uid = c.get('uid')
    const { file, options, unit } = await readUpload(ctx, c)
    const matcher = new Matcher(importCandidates(ctx, uid))
    const held = new Held(ctx, uid)

    type Row = { source_name: string; count: number; workouts: number; match: Match | null; suggestions: { id: number; name: string }[]; new_guess: Guess | null }
    const exercises = new Map<string, Row>()
    let first = Infinity, last = -Infinity
    for (const w of file.workouts) {
      first = Math.min(first, w.wall)
      last = Math.max(last, w.wall)
      const inThisOne = new Set<string>()
      for (const { name, sets } of w.exercises) {
        let row = exercises.get(name)
        if (!row) {
          const match = matcher.find(name) ?? null
          row = { source_name: name, count: 0, workouts: 0, match, suggestions: match ? [] : matcher.suggest(name), new_guess: match ? null : guessNew(name) }
          exercises.set(name, row)
        }
        row.count += sets.length
        if (!inThisOne.has(name)) row.workouts++
        inThisOne.add(name)
      }
    }
    return c.json({ data: {
      format: file.format,
      unit,
      needs_unit: !unit,
      needs_date_order: file.needsDateOrder,
      workouts: file.workouts.length,
      sets: file.workouts.reduce((n, w) => n + setCount(w), 0),
      first_date: wallText(first).slice(0, 10),
      last_date: wallText(last).slice(0, 10),
      already_imported: readyWorkouts(ctx, uid, file, options.timezone).filter((w) => held.has(w)).length,
      months: monthSeries(file.workouts, first, last),
      exercises: [...exercises.values()],
      warnings: file.warnings.list,
    } })
  })

  /**
   * Nothing is written before every name has an exercise. After that each batch is a transaction of
   * its own, as each workout was on the self-hosted server: an import that is cut off (by the free
   * plan's daily row writes, say) keeps what it stored, and sending the file again adds the rest.
   */
  api.post('/import', async (c) => {
    const uid = c.get('uid')
    const { file, options, unit } = await readUpload(ctx, c)
    if (!unit) throw new ApiError('IMPORT_UNIT_REQUIRED')
    if (file.needsDateOrder) throw new ApiError('IMPORT_DATE_ORDER_REQUIRED')
    const { ids, created } = settleExercises(ctx, uid, file, readMapping(options.mapping))

    const held = new Held(ctx, uid)
    const fresh: ReadyWorkout[] = []
    let tooLarge = 0
    for (const w of readyWorkouts(ctx, uid, file, options.timezone)) {
      if (held.hasKey(w.key)) continue
      if (setCount(w) > MAX_WORKOUT_SETS) {
        tooLarge++
        file.warnings.add('workout_too_large', `${w.title} ${wallText(w.wall).slice(0, 10)}`)
        continue
      }
      if (held.has(w)) continue
      held.add(w)
      for (const e of w.exercises) {
        e.notes = truncate(e.notes, 2000)
        for (const s of e.sets) s.weight = Math.round(s.weight * (unit === 'kg' ? LBS_PER_KG : 1) * 10_000) / 10_000
      }
      fresh.push(w)
    }

    let imported = 0
    for (const batch of batches(fresh)) {
      try {
        imported += storeWorkouts(ctx, uid, batch, (name) => ids.get(name)!)
      } catch (err) {
        throw isForeignKeyViolation(err) ? new ApiError('UNKNOWN_EXERCISES') : err
      }
      // Writes become permanent, and waiting requests run, only once this one lets go of the thread.
      await new Promise((done) => setTimeout(done))
    }
    return c.json({ data: {
      imported, skipped_duplicates: file.workouts.length - tooLarge - imported, created_exercises: created, warnings: file.warnings.list,
    } })
  })
}
