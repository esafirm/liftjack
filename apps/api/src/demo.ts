import { metaStore } from './catalog.ts'
import type { Ctx } from './context.ts'
import { marks, type Db, type SqlValue } from './db.ts'
import { hashPassword } from './password.ts'
import { DEMO_EMAIL } from './stores/users.ts'
import { addDays, dayIn, toSql } from './time.ts'

/** Published, like the address, so the account exists only with DEMO_MODE. */
export const DEMO_PASSWORD = 'password123'
/** Raise it when the plan below changes, so a running demo is built again. */
const PLAN = 1

const WEEKS = 12
/** The lighter week, counted from 0. */
const LIGHT_WEEK = 6

type Lift = {
  slug: string
  sets: number
  /** From and to: the reps climb by one a week, then the weight goes up and they start over. Seconds for a hold. */
  reps: [from: number, to: number]
  /** In lbs. Without it the reps alone climb. */
  weight?: [start: number, step: number]
  hold?: true
  rest: number
  superset?: 1
}
type Day = { name: string; weekday: number; lifts: Lift[] }

const DAYS: Day[] = [
  {
    name: 'Upper A', weekday: 0, lifts: [
      { slug: 'barbell-bench-press', sets: 4, reps: [5, 6], weight: [155, 5], rest: 180 },
      { slug: 'barbell-row', sets: 4, reps: [6, 8], weight: [135, 5], rest: 150 },
      { slug: 'overhead-press', sets: 3, reps: [6, 8], weight: [85, 5], rest: 150 },
      { slug: 'lat-pulldown', sets: 3, reps: [8, 10], weight: [120, 10], rest: 90 },
      { slug: 'dumbbell-curl', sets: 3, reps: [9, 12], weight: [25, 5], rest: 60, superset: 1 },
      { slug: 'triceps-pushdown', sets: 3, reps: [10, 12], weight: [50, 5], rest: 60, superset: 1 },
    ],
  },
  {
    name: 'Lower A', weekday: 1, lifts: [
      { slug: 'barbell-squat', sets: 4, reps: [5, 6], weight: [205, 5], rest: 180 },
      { slug: 'romanian-deadlift', sets: 3, reps: [8, 10], weight: [155, 10], rest: 120 },
      { slug: 'leg-press', sets: 3, reps: [10, 12], weight: [270, 20], rest: 120 },
      { slug: 'leg-curl', sets: 3, reps: [10, 12], weight: [80, 5], rest: 75 },
      { slug: 'standing-calf-raise', sets: 4, reps: [12, 15], weight: [140, 10], rest: 60 },
      { slug: 'plank', sets: 3, reps: [40, 90], hold: true, rest: 60 },
    ],
  },
  {
    name: 'Upper B', weekday: 3, lifts: [
      { slug: 'incline-dumbbell-press', sets: 4, reps: [8, 10], weight: [55, 5], rest: 120 },
      { slug: 'pullup', sets: 4, reps: [5, 10], rest: 120 },
      { slug: 'dumbbell-shoulder-press', sets: 3, reps: [8, 11], weight: [40, 5], rest: 90 },
      { slug: 'seated-cable-row', sets: 3, reps: [10, 12], weight: [110, 10], rest: 90 },
      { slug: 'lateral-raise', sets: 3, reps: [11, 15], weight: [15, 5], rest: 45, superset: 1 },
      { slug: 'face-pull', sets: 3, reps: [12, 15], weight: [35, 5], rest: 45, superset: 1 },
    ],
  },
  {
    name: 'Lower B', weekday: 4, lifts: [
      { slug: 'barbell-deadlift', sets: 3, reps: [4, 5], weight: [245, 10], rest: 210 },
      { slug: 'hip-thrust', sets: 3, reps: [8, 10], weight: [185, 10], rest: 120 },
      { slug: 'bulgarian-split-squat', sets: 3, reps: [8, 10], weight: [30, 5], rest: 90 },
      { slug: 'leg-extension', sets: 3, reps: [12, 15], weight: [90, 10], rest: 60 },
      { slug: 'hanging-knee-raise', sets: 3, reps: [8, 15], rest: 60 },
    ],
  },
]
/** The cycle as the program has it: indexes into DAYS, null is rest. */
const CYCLE = [0, 1, null, 2, 3, null, null]
/** Life happens: sessions that were skipped, by week and day. */
const MISSED = ['3:3', '8:2']
const NOTES: Record<string, string> = {
  '0:0': 'First week back. Kept a rep or two in the tank.',
  '5:1': 'Squats moved well. Belt on for the last two sets.',
  [`${LIGHT_WEEK}:0`]: 'Lighter week. Slow reps, out of the gym early.',
  '10:3': 'Best deadlift day so far.',
}
const RUNS: Record<number, [meters: number, secondsPerKm: number]> = { 1: [4000, 372], 4: [4500, 366], 7: [5000, 361], 9: [5000, 352], 10: [5500, 355] }

const MEALS: { meal: string; foods: [name: string, serving: string, protein: number, carbs: number, fat: number, fiber: number][] }[] = [
  {
    meal: 'breakfast', foods: [
      ['Porridge with whey and berries', '1 bowl', 36, 62, 11, 9],
      ['Three-egg omelette on rye toast', '1 plate', 33, 38, 24, 6],
      ['Skyr with granola and apple', '1 bowl', 31, 66, 12, 8],
    ],
  },
  {
    meal: 'lunch', foods: [
      ['Chicken burrito bowl', '1 bowl', 52, 74, 19, 12],
      ['Tuna pasta salad', '1 box', 44, 78, 17, 7],
      ['Turkey and hummus wrap with soup', '1 wrap', 46, 69, 20, 10],
      ['Tofu stir-fry with rice', '1 plate', 38, 82, 21, 9],
    ],
  },
  {
    meal: 'dinner', foods: [
      ['Baked salmon, potatoes and green beans', '1 plate', 47, 61, 28, 9],
      ['Beef chilli with rice', '1 bowl', 50, 72, 23, 13],
      ['Roast chicken, couscous and salad', '1 plate', 54, 64, 22, 8],
      ['Prawn noodles with vegetables', '1 bowl', 43, 79, 18, 7],
      ['Lentil curry with naan', '1 plate', 34, 92, 20, 17],
    ],
  },
  {
    meal: 'snacks', foods: [
      ['Protein shake and a banana', '1 shake', 28, 33, 4, 3],
      ['Cottage cheese with pear', '1 pot', 24, 26, 8, 4],
      ['Peanut butter on rice cakes', '3 cakes', 14, 34, 17, 4],
    ],
  },
]
const FOOD_DAYS = 14

/** A number from 0 to 1 that looks random and is always the same for the same words (FNV-1a). */
function chance(...words: (string | number)[]): number {
  let h = 0x811c9dc5
  for (const c of words.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32
}
const to5 = (lbs: number) => Math.round(lbs / 5) * 5

/** What a lift asks for in a week. */
function target(lift: Lift, week: number): { sets: number; reps: number; weight: number; duration: number } {
  const light = week === LIGHT_WEEK
  const [from, to] = lift.reps
  // The lighter week is no step forward, so the one after it goes on where the one before left off.
  const done = week > LIGHT_WEEK ? week - 1 : week
  const sets = light ? lift.sets - 1 : lift.sets
  if (lift.hold) return { sets, reps: 0, weight: 0, duration: light ? from : Math.min(to, from + done * 5) }
  if (!lift.weight) return { sets, reps: light ? from : Math.min(to, from + Math.floor(done / 2)), weight: 0, duration: 0 }
  const span = to - from + 1
  const weight = lift.weight[0] + lift.weight[1] * Math.floor(done / span)
  return { sets, reps: light ? from : from + (done % span), weight: light ? to5(weight * 0.85) : weight, duration: 0 }
}

type SetRow = { reps?: number; weight?: number; duration?: number; distance?: number; rpe?: number; warmup?: boolean }

function setsOf(lift: Lift, week: number, first: boolean): SetRow[] {
  const t = target(lift, week)
  const light = week === LIGHT_WEEK
  const warmups: SetRow[] = first && lift.weight ? [{ weight: to5(t.weight * 0.5), reps: 8, warmup: true }, { weight: to5(t.weight * 0.75), reps: 4, warmup: true }] : []
  return [...warmups, ...Array.from({ length: t.sets }, (_, i): SetRow => {
    const tired = !light && i === t.sets - 1 && chance(lift.slug, week, 'tired') < 0.3
    if (lift.hold) return { duration: t.duration - (tired ? 5 : 0) }
    return { weight: t.weight, reps: t.reps - (tired ? 1 : 0), ...(first ? { rpe: light ? 6 : 7.5 + Math.min(i, 3) * 0.5 } : {}) }
  })]
}

/** One INSERT for many rows, `rows` short enough for the 100 parameters a statement takes. */
function insertRows(db: Db, table: string, columns: string[], rows: SqlValue[][]) {
  const most = Math.floor(100 / columns.length)
  for (let i = 0; i < rows.length; i += most) {
    const part = rows.slice(i, i + most)
    db.run(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${part.map((r) => `(${marks(r.length)})`).join(', ')}`, ...part.flat())
  }
}

function build(db: Db, uid: number, today: string) {
  const slugs = [...DAYS.flatMap((d) => d.lifts.map((l) => l.slug)), 'running']
  const ids = new Map(db.all<{ slug: string; id: number }>(`SELECT slug, id FROM exercises WHERE slug IN (${marks(slugs.length)})`, ...slugs).map((r) => [r.slug, r.id]))
  const idOf = (slug: string) => {
    const id = ids.get(slug)
    if (!id) throw new Error(`the demo needs ${slug}, which the catalog doesn't have`)
    return id
  }
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7
  const firstMonday = addDays(today, -weekday - 7 * (WEEKS - 1))

  const program = db.run('INSERT INTO programs (user_id, name, notes, created_at) VALUES (?, ?, ?, ?)',
    uid, 'Upper / Lower', 'Four days a week. Add a rep each week, then add weight and start the reps over.', `${firstMonday} 08:00:00`).id
  const dayIds = new Map<number, number>()
  CYCLE.forEach((n, order) => {
    const day = n === null ? undefined : DAYS[n]!
    const dayId = db.run('INSERT INTO program_days (program_id, order_index, is_rest_day, name) VALUES (?, ?, ?, ?)', program, order, day ? 0 : 1, day?.name ?? 'Rest').id
    if (n === null || !day) return
    dayIds.set(n, dayId)
    // Training is done by yesterday, so a day of this week still ahead has this week's targets.
    const next = day.weekday < weekday ? WEEKS : WEEKS - 1
    day.lifts.forEach((lift, i) => {
      const pe = db.run('INSERT INTO program_exercises (program_id, program_day_id, exercise_id, order_index, rest_seconds, superset_group) VALUES (?, ?, ?, ?, ?, ?)',
        program, dayId, idOf(lift.slug), i, lift.rest, lift.superset ?? null).id
      const t = target(lift, next)
      insertRows(db, 'program_sets', ['program_exercise_id', 'set_number', 'target_reps', 'target_weight', 'target_duration'],
        Array.from({ length: t.sets }, (_, s) => [pe, s + 1, t.reps, t.weight, t.duration]))
    })
  })

  const addWorkout = (day: string, minute: number, name: string, notes: string, seconds: number, dayId: number | null, exercises: { slug: string; rest: number; superset?: number; sets: SetRow[] }[]) => {
    const at = toSql(new Date(Date.parse(`${day}T00:00:00Z`) + minute * 60_000))
    const workout = db.run(
      'INSERT INTO workouts (user_id, name, notes, duration, started_at, created_at, tz_offset_minutes, program_id, program_day_id) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
      uid, name, notes, seconds, at, at, dayId && program, dayId).id
    exercises.forEach((e, i) => {
      const we = db.run('INSERT INTO workout_exercises (workout_id, exercise_id, order_index, rest_seconds, superset_group) VALUES (?, ?, ?, ?, ?)',
        workout, idOf(e.slug), i, e.rest, e.superset ?? null).id
      insertRows(db, 'sets', ['workout_exercise_id', 'set_number', 'reps', 'weight', 'duration', 'distance', 'rpe', 'is_warmup'],
        e.sets.map((s, n) => [we, n + 1, s.reps ?? 0, s.weight ?? 0, s.duration ?? 0, s.distance ?? 0, s.rpe ?? 0, s.warmup ? 1 : 0]))
    })
  }
  for (let week = 0; week < WEEKS; week++) {
    const monday = addDays(firstMonday, week * 7)
    DAYS.forEach((day, n) => {
      const date = addDays(monday, day.weekday)
      // Today's session is still to come: one at 17:00 would be in the future for most of the day.
      if (date >= today || MISSED.includes(`${week}:${n}`)) return
      const minute = 17 * 60 + Math.floor(chance(week, n, 'start') * 100)
      const seconds = (week === LIGHT_WEEK ? 2400 : 3500) + Math.floor(chance(week, n, 'length') * 900)
      addWorkout(date, minute, day.name, NOTES[`${week}:${n}`] ?? '', seconds, dayIds.get(n)!,
        day.lifts.map((l, i) => ({ slug: l.slug, rest: l.rest, superset: l.superset, sets: setsOf(l, week, i === 0) })))
    })
    const run = RUNS[week]
    const saturday = addDays(monday, 5)
    if (run && saturday < today) {
      const duration = Math.round(run[0] / 1000 * run[1])
      addWorkout(saturday, 9 * 60 + 20, 'Easy run', '', duration, null, [{ slug: 'running', rest: 0, sets: [{ distance: run[0], duration }] }])
    }
  }

  // Today is logged at midnight, which is never in the future.
  const days = WEEKS * 7
  const weighIns = Array.from({ length: days }, (_, i) => days - 1 - i).filter((ago) => ago === 0 || chance(ago, 'scale') > 0.25)
  insertRows(db, 'weight_logs', ['user_id', 'weight', 'logged_at', 'logged_on'], weighIns.map((ago) => {
    const day = addDays(today, -ago)
    const lbs = 184.4 - 5.8 * (1 - ago / days) + (chance(ago, 'water') - 0.5) * 1.6
    return [uid, Math.round(lbs * 10) / 10, `${day} ${ago === 0 ? '00:00:00' : '07:10:00'}`, day]
  }))

  const times = ['07:40:00', '12:30:00', '19:30:00', '16:00:00']
  const foods: SqlValue[][] = []
  for (let ago = FOOD_DAYS - 1; ago >= 0; ago--) {
    const day = addDays(today, -ago)
    MEALS.forEach(({ meal, foods: menu }, m) => {
      // Today has breakfast and lunch so far.
      if (ago === 0 && m > 1) return
      const [name, serving, protein, carbs, fat, fiber] = menu[(ago + m) % menu.length]!
      foods.push([uid, name, meal, protein * 4 + carbs * 4 + fat * 9, protein, carbs, fat, fiber, serving, `${day} ${ago === 0 ? '00:00:00' : times[m]}`, day])
    })
  }
  insertRows(db, 'food_logs', ['user_id', 'name', 'meal', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'serving_size', 'logged_at', 'logged_on'], foods)
  insertRows(db, 'saved_foods', ['user_id', 'name', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'serving_size'],
    MEALS.map(({ foods: [food] }) => {
      const [name, serving, protein, carbs, fat, fiber] = food!
      return [uid, name, protein * 4 + carbs * 4 + fat * 9, protein, carbs, fat, fiber, serving]
    }))
}

/** All the account holds, children through their cascades. Workouts and programs go before the exercises they point at. */
function clear(db: Db, uid: number) {
  for (const table of ['workouts', 'programs', 'active_sessions', 'weight_logs', 'food_logs', 'saved_foods', 'exercise_tracking_overrides', 'exercise_photos', 'deleted_workout_client_ids', 'deleted_log_client_ids'])
    db.run(`DELETE FROM ${table} WHERE user_id = ?`, uid)
  db.run('DELETE FROM exercises WHERE owner_user_id = ?', uid)
}

/**
 * With DEMO_MODE, the demo account and a history that always ends today. Everyone can sign in to it, so a
 * start on a later day builds it again from nothing, which also takes away what visitors left. Any other
 * start reads two rows.
 */
export async function seedDemo(ctx: Ctx) {
  const { db } = ctx
  const now = toSql(ctx.now())
  const today = dayIn('UTC', ctx.now())
  const meta = metaStore(db)
  const user = db.get<{ id: number; password_hash: string; is_admin: number }>('SELECT id, password_hash, is_admin FROM users WHERE email = ? COLLATE NOCASE', DEMO_EMAIL)
  const held = JSON.parse(meta.get('demo') ?? '{}') as { plan?: number; day?: string; uid?: number; hash?: string }
  // Comparing the stored hash tells a changed password without the work of checking it.
  const untouched = user !== undefined && user.id === held.uid && user.password_hash === held.hash && user.is_admin === 0
  if (untouched && held.plan === PLAN && (held.day ?? '') >= today) return

  const hash = untouched ? user.password_hash : await hashPassword(DEMO_PASSWORD)
  db.tx(() => {
    let uid = user?.id
    if (uid === undefined)
      uid = db.run('INSERT INTO users (email, password_hash, consent_at, created_at) VALUES (?, ?, ?, ?)', DEMO_EMAIL, hash, now, `${addDays(today, -WEEKS * 7)} 08:00:00`).id
    else if (!untouched)
      // Whoever signed in with another password is signed out.
      db.run('UPDATE users SET password_hash = ?, is_admin = 0, token_version = token_version + 1, updated_at = ? WHERE id = ?', hash, now, uid)
    db.run('INSERT OR REPLACE INTO user_settings (user_id, calorie_target, protein_target, carb_target, fat_target, display_name, onboarded_at) VALUES (?, 2300, 165, 240, 75, ?, ?)', uid, 'Demo', now)
    clear(db, uid)
    build(db, uid, today)
    meta.set('demo', JSON.stringify({ plan: PLAN, day: today, uid, hash }))
  })
}
