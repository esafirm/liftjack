import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { ALIASES } from '../src/importer/aliases.ts'
import { delimiterOf, records } from '../src/importer/csv.ts'
import { guessNew, Matcher, normKey } from '../src/importer/match.ts'
import { CATALOG as SHIPPED } from '../src/catalog/index.ts'
import { keyOf, MAX_EXERCISE_NAMES, MAX_WORKOUTS, parseDuration, parseFile, parseNumber, setCount, unguard, wallText, type Workout } from '../src/importer/parse.ts'
import { parseOffset, parseWhen, type DateOrder } from '../src/importer/when.ts'

const NOW = new Date('2026-12-09T12:00:00Z')
const fixture = (name: string) => readFileSync(new URL(`testdata/${name}`, import.meta.url))
const read = (data: string | Uint8Array, order?: DateOrder) => parseFile(typeof data === 'string' ? new TextEncoder().encode(data) : data, order, NOW)
const code = (data: string | Uint8Array, order?: DateOrder) => {
  try {
    read(data, order)
  } catch (e: any) {
    return e.code
  }
}
const HEAD = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight (kg),Reps\n'
const LYFTR = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight (kg),Reps,Distance (meters),Seconds,Notes,Workout Notes,RPE,Superset,Tracking Type,Duration (s)\n'
const TYPED = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n'
const days = (f: { workouts: Workout[] }) => f.workouts.map((w) => wallText(w.wall))

test('records: quotes, line breaks, blank lines and odd quotes', () => {
  expect([...records('a,"b ""x"", y",\r\n\r\n"two\r\nlines",5" pipe,"lazy"x"\n,', ',')]).toEqual([
    ['a', 'b "x", y', ''], ['two\nlines', '5" pipe', 'lazy"x'], ['', ''],
  ])
  expect([...records('a,"never closed\nb', ',')]).toEqual([['a', 'never closed\nb']])
  expect(['a;b,c;d', 'a\tb\tc,d', 'a', '\n\na;b'].map(delimiterOf)).toEqual([';', '\t', ',', ';'])
})

test('a file with one row per set', () => {
  const f = read(fixture('set_rows_comma.csv'))
  expect([f.format, f.unit, f.workouts.length]).toEqual(['set_rows', '', 2])
  const [push, run] = f.workouts as [Workout, Workout]
  expect(push).toMatchObject({ title: 'Push Day', duration: 3900, notes: 'Heavy day', wall: Date.parse('2026-03-01T18:30:00Z') })
  expect(push.exercises).toHaveLength(3)
  expect(push.exercises[0]).toMatchObject({ notes: 'Felt good', sets: [{ weight: 60 }, { weight: 62.5, rpe: 8.5 }, { reps: 7 }] })
  expect(run.exercises[0]!.sets[0]).toMatchObject({ distance: 5000, seconds: 1500 })
  expect(run.exercises[1]!.sets[0]).toMatchObject({ reps: 0, weight: 0, seconds: 60 })
  expect(read(fixture('set_rows_unit_header.csv')).unit).toBe('lb')
})

test('semicolons and decimal commas', () => {
  const f = read(fixture('set_rows_semicolon.csv'))
  const w = f.workouts[0]!
  expect([f.unit, w.title, w.duration, w.notes, w.exercises[0]!.notes]).toEqual(['kg', 'Leg Day; heavy', 3720, 'Quads, glutes', 'Depth ok'])
  expect(w.exercises[0]!.sets.map((s) => [s.weight, s.rpe, s.warmup])).toEqual([[40, 0, true], [62.5, 7.5, false], [62.5, 8, false], [50, 0, false]])
  expect(f.warnings.list).toEqual([{ code: 'set_type_flattened', count: 1, detail: 'dropset' }])
})

test('the other layout, in kg and km or lb and miles', () => {
  const kg = read(fixture('typed_set_rows_kg.csv')), lb = read(fixture('typed_set_rows_lbs.csv'))
  expect([kg.format, kg.unit, lb.unit]).toEqual(['typed_set_rows', 'kg', 'lb'])
  const w = kg.workouts[0]!
  expect(w).toMatchObject({ title: 'Upper A', notes: 'Good session', duration: 65 * 60, wall: Date.parse('2026-03-01T18:30:00Z') })
  expect(w.exercises[0]).toMatchObject({ notes: 'Pause reps', sets: [{ warmup: true }, { warmup: false, rpe: 8 }, { warmup: false }] })
  expect(w.exercises.map((e) => e.superset)).toEqual([0, 0, 0, 1, 1, 2])
  expect(kg.warnings.list).toEqual([{ code: 'set_type_flattened', count: 1, detail: 'failure' }, { code: 'set_type_flattened', count: 1, detail: 'dropset' }])
  expect(kg.workouts[1]!.exercises[0]!.sets[0]).toMatchObject({ distance: 5000, seconds: 1800 })
  expect(lb.workouts[1]!.exercises[0]!.sets[0]).toMatchObject({ distance: 8046.72 })
})

test('a superset id that comes back after a gap is another group', () => {
  const row = (name: string, id: string) => `W,2026-01-01 10:00:00,,,${name},${id},,0,normal,1,1,0,0,\n`
  const f = read(TYPED + row('A', '5') + row('B', '5') + row('C', '') + row('D', '5'))
  expect(f.workouts[0]!.exercises.map((e) => e.superset)).toEqual([1, 1, 0, 2])
})

test("Liftjack's own export: supersets, types, exact duration, offset, empty exercises and workouts", () => {
  const old = read(fixture('lyftr_export.csv'))
  expect(old.workouts[0]!.exercises[0]!.sets.map((s) => [s.warmup, s.distance, s.seconds])).toEqual([[true, 0, 0], [false, 100, 30], [false, 0, 0]])
  expect(old.warnings.list).toEqual([])

  const f = read(LYFTR.trimEnd() + ',UTC Offset\n' +
    "2026-03-01 18:30:00,'=Push,1m,Bench,1,60,5,0,0,'+n,'-w,8,1,weight_reps,45,-05:00\n" +
    "2026-03-01 18:30:00,'=Push,1m,Row,1,40,12,0,0,,,,1,Reps,45,-05:00\n" +
    "2026-03-01 18:30:00,'=Push,1m,Hold,,,,,,note,,,,time,45,-05:00\n" +
    '2026-03-02 18:30:00,,2m,,,,,,,,w note,,,,soon,\n')
  const [push, rest] = f.workouts as [Workout, Workout]
  expect(push).toMatchObject({ title: '=Push', notes: '-w', duration: 45, offset: -300 })
  expect(push.exercises.map((e) => [e.name, e.notes, e.superset, e.trackingType, e.sets.length])).toEqual([
    ['Bench', '+n', 1, 'weight_reps', 1], ['Row', '', 1, 'reps', 1], ['Hold', 'note', 0, 'time', 0],
  ])
  // An exact duration that can't be read falls back to the rounded one.
  expect(rest).toMatchObject({ title: 'Workout', notes: 'w note', exercises: [], duration: 120, offset: undefined })
})

test('in an export a "1" after a working set is the same exercise again, a late warm-up is not', () => {
  const row = (order: string) => `2026-03-01 18:30:00,Push,1m,Bench,${order},60,5,0,0,,,,,,60\n`
  expect(read(LYFTR + row('1') + row('W') + row('2') + row('1')).workouts[0]!.exercises.map((e) => e.sets.length)).toEqual([3, 1])
  // Another tracker's file has no such rule, nor the guard on text or rows for empty workouts.
  const plain = read(HEAD + "2026-03-01 18:30:00,'-Push,1m,Bench,1,60,5\n2026-03-01 18:30:00,'-Push,1m,Bench,1,60,5\n2026-03-02 18:30:00,Blank,1m,,,,\n")
  expect(plain.workouts.map((w) => [w.title, w.exercises.length, setCount(w)])).toEqual([["'-Push", 1, 2]])
})

test('the guard on text comes off exactly once', () => {
  const given = ["'=SUM(1)", "'+1", "''=x", "'quoted", "'", '=notguard', 'plain']
  expect(given.map(unguard)).toEqual(['=SUM(1)', '+1', "'=x", "'quoted", "'", '=notguard', 'plain'])
})

test('durations', () => {
  const read = { '1h 5m': 3900, '45m': 2700, '1h 5m 30s': 3930, '01:02:00': 3720, '62:10': 3730, '90': 90, '90,4': 90, '1,5h': 5400, '': 0, '0m': 0 }
  for (const [s, want] of Object.entries(read)) expect(parseDuration(s), s).toBe(want)
  for (const s of ['soon', '1x', '-5', '1:2:3:4', 'h', '1:-2']) expect(parseDuration(s), s).toBeUndefined()
})

test('numbers in any notation, without the noise of floats', () => {
  const read = { '62,5': 62.5, '62.5': 62.5, '1.234,5': 1234.5, '1,234.5': 1234.5, '59.99999999999999': 60, '1e2': 100, '': 0, '-0': 0 }
  for (const [s, want] of Object.entries(read)) expect(parseNumber(s), s).toBe(want)
  for (const s of ['x', '-5', '1,2,3', '0x10', 'Infinity', '12 kg']) expect(parseNumber(s), s).toBeUndefined()
})

test('dates with their time, in words, with an offset', () => {
  const read: Record<string, string> = {
    '2026-03-01 18:30': '2026-03-01T18:30:00', '2026-03-01T18:30:05.123': '2026-03-01T18:30:05', '2026/03/01 18:30': '2026-03-01T18:30:00', '2026-03-01': '2026-03-01T00:00:00',
    '1 Mar 2026, 18:30': '2026-03-01T18:30:00', '1 Mar 2026, 6:30 PM': '2026-03-01T18:30:00', 'March 1, 2026, 6:30 PM': '2026-03-01T18:30:00', 'Mar 1, 2026 12:05 AM': '2026-03-01T00:05:00',
    '2026-03-01T18:30:00-05:00': '2026-03-01T18:30:00', '3/1/2026 6:30:10 PM': '2026-03-01T18:30:10',
  }
  for (const [s, want] of Object.entries(read)) expect(wallText(parseWhen(s)!.wall), s).toBe(want)
  expect(['2026-03-01T18:30:00-05:00', '2026-03-01 18:30:00 +0530', '2026-03-01 18:30:00Z', '2026-03-01 18:30'].map((s) => parseWhen(s)!.offset)).toEqual([-300, 330, 0, undefined])
  for (const s of ['', 'not a date', '2026-02-30 10:00', '2026-13-01', '2026-01-01 24:00', '1 Foo 2026', '13/13/2026', '31.12.2025 10', '1.2/2026']) expect(parseWhen(s), s).toBeUndefined()
  for (const s of ['', '5', '+99:00', '+05:7x', 'UTC']) expect(parseOffset(s), s).toBeUndefined()
})

test('dates with dots, short years too', () => {
  const dmy = ['31.12.2025', '31.12.25', '31.12.2025 18:30', '31.12.25, 18:30:05', '1.2.2025 07:05'].map((s) => wallText(parseWhen(s, 'dmy')!.wall))
  expect(dmy).toEqual(['2025-12-31T00:00:00', '2025-12-31T00:00:00', '2025-12-31T18:30:00', '2025-12-31T18:30:05', '2025-02-01T07:05:00'])
  expect(wallText(parseWhen('12/31/25 6:30 PM')!.wall)).toBe('2025-12-31T18:30:00')
})

test.each(['/', '.'])('the order of dates written with %s', (sep) => {
  const file = (...dates: string[]) => HEAD + dates.map((d, i) => `${d.replaceAll('/', sep)} 10:00,W${i},,Squat,1,5,5\n`).join('')
  const last = (order: DateOrder | undefined, ...dates: string[]) => {
    const f = read(file(...dates), order)
    return [days(f).at(-1)!.slice(0, 10), f.needsDateOrder]
  }
  // One date settles the whole file, wherever it is and whatever was asked for.
  expect(last(undefined, '13/02/2026', '01/03/2026')).toEqual(['2026-03-01', false])
  expect(days(read(file('01/03/2026', '13/02/2026')))[0]).toBe('2026-03-01T10:00:00')
  expect(last('dmy', '02/13/2026', '03/01/2026')).toEqual(['2026-03-01', false])
  expect(last(undefined, '03/04/2026')).toEqual(['2026-03-04', true])
  expect(last('dmy', '03/04/2026')).toEqual(['2026-04-03', false])
  expect(last('mdy', '03/04/2026')).toEqual(['2026-03-04', false])
  expect(code(file('13/02/2026', '02/13/2026'))).toBe('IMPORT_DATE_ORDER_CONFLICT')
  expect(read(file('2026-04-03')).needsDateOrder).toBe(false)
})

test('byte order marks, CRLF, tabs and the encodings Excel saves', () => {
  const rows = (HEAD + '31.12.2025 18:30,Push,1h,Überzüge,1,"62,5",5\n31.12.2025 18:30,Push,1h,Überzüge,2,60,5\n').replaceAll('\n', '\r\n')
  const tabs = rows.replace('"62,5"', '62;5').replaceAll(',', '\t').replace('62;5', '62,5')
  const utf16 = new Uint8Array(Buffer.from('\ufeff' + tabs, 'utf16le'))
  const ansi = new Uint8Array(Buffer.from(rows, 'latin1'))
  for (const data of [rows, '\ufeff' + rows, tabs, utf16, ansi]) {
    const w = read(data).workouts[0]!
    expect([wallText(w.wall), w.duration, w.exercises[0]!.name, ...w.exercises[0]!.sets.map((s) => s.weight)]).toEqual(['2025-12-31T18:30:00', 3600, 'Überzüge', 62.5, 60])
  }
})

test('dates no workout can have are skipped and counted', () => {
  const row = (date: string, name: string) => `${date},${name},,Squat,1,5,5\n`
  const f = read(HEAD + row('1969-12-31 23:59:59', 'Old') + row('2026-12-10 12:00:00', 'Edge') + row('2026-12-10 12:00:01', 'Past') + row('1970-01-01 00:00:00', 'Epoch'))
  expect(f.workouts.map((w) => w.title)).toEqual(['Edge', 'Epoch'])
  expect(f.warnings.list).toEqual([{ code: 'workout_date_out_of_range', count: 2, detail: '1969-12-31 23:59:59' }])
})

test('a value over its limit is dropped with a warning, one at the limit stays', () => {
  const f = read('Date,Workout Name,Duration,Exercise Name,Set Order,Weight (kg),Reps,Distance (meters),Seconds,RPE\n' +
    '2026-03-01 10:00:00,W,999999999s,Run,1,100001,100001,1000001,86401,11\n2026-03-01 10:00:00,W,,Run,2,x,1,1000000,86400,10\n')
  expect(f.workouts[0]).toMatchObject({ duration: 0, exercises: [{ sets: [
    { weight: 0, reps: 0, distance: 0, seconds: 0, rpe: 0 }, { weight: 0, reps: 1, distance: 1_000_000, seconds: 86_400, rpe: 10 },
  ] }] })
  expect(f.warnings.list).toEqual([{ code: 'unreadable_value', count: 7, detail: 'duration: 999999999s' }])
})

test('rows that are no set, a time spelled two ways, and set types', () => {
  const f = read(HEAD + 'not a date,W,,Squat,1,5,5\n2026-01-01 10:00,W,,Squat,Rest Timer,,\n2026-01-01 10:00,W,,Squat,D,5,5\n2026-01-01 10:00:00,W,,Squat,d,5,5\n' +
    `2026-01-01 10:00:00,W,,Squat,amrap,5,5\n2026-01-01 10:00:00,W,,Squat,1,5,5${',x'.repeat(9)}\n`)
  expect(f.workouts.map(setCount)).toEqual([3])
  expect(f.warnings.list).toEqual([
    { code: 'workout_unreadable_date', count: 1, detail: 'not a date' }, { code: 'set_type_flattened', count: 2, detail: 'dropset' },
    { code: 'set_type_flattened', count: 1, detail: 'other' }, { code: 'row_skipped', count: 1, detail: 'line 7' },
  ])
})

test('files it refuses, the hostile ones quickly', () => {
  expect(['', '  \n\r\n\t', '\ufeff\n', HEAD].map((s) => code(s))).toEqual(Array(4).fill('IMPORT_FILE_EMPTY'))
  expect(code('a,b,c\n1,2,3\n')).toBe('IMPORT_FORMAT_UNKNOWN')
  const rows = (n: number, row: (i: number) => string) => HEAD + Array.from({ length: n }, (_, i) => row(i)).join('')
  const start = performance.now()
  for (const file of [
    HEAD + ','.repeat(20 << 20), `${HEAD}2026-01-01 10:00:00,W,,Squat,1,5,5,${'x'.repeat(1 << 20)}`, 'c,'.repeat(200) + '\n',
    rows(MAX_EXERCISE_NAMES + 1, (i) => `2026-01-01 10:00:00,W,,Exercise ${i},1,5,5\n`),
    rows(MAX_WORKOUTS + 1, (i) => `2026-01-01 10:00:00,W${i},,Squat,1,5,5\n`),
  ]) expect(code(file)).toBe('IMPORT_FILE_TOO_COMPLEX')
  expect(performance.now() - start).toBeLessThan(5000)
})

test('the key of a workout is what the Go server gave it', () => {
  const w = read(fixture('set_rows_comma.csv')).workouts[0]!
  // printf '%s' 'set_rows|2026-03-01T18:30:00|Push Day' | shasum -a 256
  expect(keyOf('set_rows', w)).toBe('8c1a717f39fbe59b5711e13f871a3541c62cc91866675b73c963295e56bf77bd')
  expect(keyOf('typed_set_rows', w)).not.toBe(keyOf('set_rows', w))
})

const CATALOG = ([
  [1, 'Barbell Bench Press - Medium Grip', 'barbell-bench-press', 'barbell'], [2, 'Dumbbell Bench Press', 'dumbbell-bench-press', 'dumbbell'],
  [3, 'Barbell Curl', 'barbell-curl', 'barbell'], [4, 'Pullups', 'pullup', 'body-only'], [5, 'Calf Raise, Machine', 'x', 'machine'],
  [6, 'Barbell Shrug', 'barbell-shrug', 'barbell'], [7, 'Plank', 'plank', 'body-only'], [8, 'Bench Press (Barbell)', '', 'barbell'], [9, 'Cable Row', 'y', 'cable'],
] as const).map(([id, name, slug, equipment]) => ({ id, name, slug, equipment, custom: id === 8 }))

test('every alias names a catalog exercise, once', () => {
  const slugs = new Set(SHIPPED.map((e) => e.slug))
  expect(ALIASES.filter(([, slug]) => !slugs.has(slug))).toEqual([])
  expect(new Set(ALIASES.map(([name]) => normKey(name))).size).toBe(ALIASES.length)
  // As a user meets it: each name leads to its exercise with the whole catalog there.
  const all = new Matcher(SHIPPED.map((e, id) => ({ id, name: e.name, slug: e.slug, equipment: e.equipment, custom: false })))
  for (const [name, slug] of ALIASES) expect([name, SHIPPED[all.find(name)!.id]!.slug]).toEqual([name, slug])
})

test('names find their exercise', () => {
  const m = new Matcher(CATALOG)
  const found = (s: string) => {
    const hit = m.find(s)
    return hit && [hit.id, hit.how]
  }
  expect(found('Bench Press (Dumbbell)')).toEqual([2, 'alias'])
  expect(found('Pull Up')).toEqual([4, 'alias'])
  expect(found('Curl (Barbell)')).toEqual([3, 'normalised'])
  expect(found('Pullups (Bodyweight)')).toEqual([4, 'normalised'])
  expect(found('Calf Raise (Machine)')).toEqual([5, 'exact'])
  expect(found('  plank ')).toEqual([7, 'exact'])
  // The user's own exercise of that name goes before the alias.
  expect(found('Bench Press (Barbell)')).toEqual([8, 'custom'])
  expect([found('Zercher Hold (Barbell)'), found(''), new Matcher([{ ...CATALOG[0]!, name: 'Chin Up Variation', slug: 'other' }]).find('Chin Up')]).toEqual([undefined, undefined, undefined])
})

test('suggestions and what a new exercise starts from', () => {
  const m = new Matcher(CATALOG)
  const near = m.suggest('Incline Bench Press (Barbell)')
  expect(near.length).toBeLessThanOrEqual(3)
  expect(near.map((s) => s.id)).toContain(1)
  expect(m.suggest('Qwertyuiop')).toEqual([])
  const guess = (s: string) => Object.values(guessNew(s)).join()
  expect(['Zercher Curl (Barbell)', 'Rear Delt Row (Cable)', 'Treadmill Running', 'Hip Thrust (Machine)', 'Something Unheard Of', 'Skull Crusher (Dumbbell)'].map(guess)).toEqual([
    'biceps,strength,barbell', 'middle-back,strength,cable', 'quadriceps,cardio,other', 'glutes,strength,machine', ',strength,body-only', 'triceps,strength,dumbbell',
  ])
})
