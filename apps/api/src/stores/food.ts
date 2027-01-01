import type { Ctx } from '../context.ts'
import { ApiError } from '../errors.ts'
import { decimal } from '../openfoodfacts.ts'
import { addDays, toJson, toSql } from '../time.ts'

type Food = {
  name: string
  brand: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  serving_size: string
  /** The serving as a number of `serving_unit`, 0 when it isn't known. */
  serving_quantity: number
  serving_unit: string
  barcode: string
}
export type SavedFoodInput = Food
export type FoodLogInput = Food & {
  meal: string
  servings: number
  image_url: string
  /** Stored instant. */
  logged_at: string
  /** The day of the diary it is filed under. Kept, so it stays there when the account changes zones. */
  logged_on: string
  client_id: string
}
type FoodLogRow = FoodLogInput & { id: number; user_id: number; created_at: string }
type SavedFoodRow = Food & { id: number; user_id: number; created_at: string }

const LOG = `SELECT id, user_id, name, brand, meal, calories, protein, carbs, fat, fiber, servings, serving_size, serving_quantity, serving_unit,
  barcode, image_url, logged_at, logged_on, created_at, COALESCE(client_id, '') AS client_id FROM food_logs`
const SAVED = `SELECT id, user_id, name, brand, calories, protein, carbs, fat, fiber, serving_size, serving_quantity, serving_unit, barcode, created_at
  FROM saved_foods`

function logJson({ barcode, image_url, client_id, ...f }: FoodLogRow) {
  return {
    ...f, logged_at: toJson(f.logged_at), created_at: toJson(f.created_at),
    ...(barcode ? { barcode } : {}), ...(image_url ? { image_url } : {}), ...(client_id ? { client_id } : {}),
  }
}
const savedJson = ({ barcode, ...f }: SavedFoodRow) => ({ ...f, created_at: toJson(f.created_at), ...(barcode ? { barcode } : {}) })

export const listFood = (ctx: Ctx, uid: number, day: string) =>
  ctx.db.all<FoodLogRow>(`${LOG} WHERE user_id = ? AND logged_on = ? ORDER BY logged_at, id`, uid, day).map(logJson)

export function getFood(ctx: Ctx, uid: number, id: number) {
  const row = ctx.db.get<FoodLogRow>(`${LOG} WHERE id = ? AND user_id = ?`, id, uid)
  if (!row) throw new ApiError('ENTRY_NOT_FOUND')
  return logJson(row)
}

const values = (f: FoodLogInput) => [
  f.name, f.brand, f.meal, f.calories, f.protein, f.carbs, f.fat, f.fiber, f.servings, f.serving_size, f.serving_quantity, f.serving_unit,
  f.barcode, f.image_url, f.logged_at, f.logged_on,
]

/**
 * Logs an entry. `created` is false when its client_id names one that is already there, which comes
 * back as it is, so a retry after a lost response is harmless.
 */
export function createFood(ctx: Ctx, uid: number, f: FoodLogInput) {
  return ctx.db.tx(() => {
    if (f.client_id) {
      const saved = ctx.db.get<{ id: number }>('SELECT id FROM food_logs WHERE user_id = ? AND client_id = ?', uid, f.client_id)
      if (saved) return { entry: getFood(ctx, uid, saved.id), created: false }
      // A late retry must not bring back what the user deleted since.
      if (ctx.db.get('SELECT 1 FROM deleted_log_client_ids WHERE user_id = ? AND client_id = ?', uid, f.client_id)) throw new ApiError('ENTRY_DELETED')
    }
    const { id } = ctx.db.run(
      `INSERT INTO food_logs (name, brand, meal, calories, protein, carbs, fat, fiber, servings, serving_size, serving_quantity, serving_unit,
         barcode, image_url, logged_at, logged_on, user_id, client_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ...values(f), uid, f.client_id || null, toSql(ctx.now()),
    )
    return { entry: getFood(ctx, uid, id), created: true }
  })
}

/** Replaces an entry. Its client_id stays the one it was saved with. */
export function updateFood(ctx: Ctx, uid: number, id: number, f: FoodLogInput) {
  ctx.db.run(
    `UPDATE food_logs SET name = ?, brand = ?, meal = ?, calories = ?, protein = ?, carbs = ?, fat = ?, fiber = ?, servings = ?, serving_size = ?,
       serving_quantity = ?, serving_unit = ?, barcode = ?, image_url = ?, logged_at = ?, logged_on = ? WHERE id = ? AND user_id = ?`,
    ...values(f), id, uid,
  )
  return getFood(ctx, uid, id)
}

export function deleteFood(ctx: Ctx, uid: number, id: number) {
  ctx.db.tx(() => {
    ctx.db.run(
      `INSERT OR IGNORE INTO deleted_log_client_ids (user_id, client_id)
       SELECT user_id, client_id FROM food_logs WHERE id = ? AND user_id = ? AND client_id IS NOT NULL`, id, uid,
    )
    if (!ctx.db.run('DELETE FROM food_logs WHERE id = ? AND user_id = ?', id, uid).changes) throw new ApiError('ENTRY_NOT_FOUND')
  })
}

/** The day's totals, and the workouts that were on that day where they happened. */
export function dailyStats(ctx: Ctx, uid: number, day: string) {
  const t = ctx.db.get<{ calories: number; protein: number; carbs: number; fat: number; fiber: number }>(
    `SELECT COALESCE(SUM(calories), 0) AS calories, COALESCE(SUM(protein), 0) AS protein, COALESCE(SUM(carbs), 0) AS carbs,
       COALESCE(SUM(fat), 0) AS fat, COALESCE(SUM(fiber), 0) AS fiber
     FROM food_logs WHERE user_id = ? AND logged_on = ?`, uid, day,
  )!
  // The range lets the index pass over the rest of the history. No zone is a day and a half from UTC.
  const { n } = ctx.db.get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM workouts WHERE user_id = ? AND started_at >= ? AND started_at < ?
       AND date(started_at, COALESCE(tz_offset_minutes, 0) || ' minutes') = ?`, uid, addDays(day, -1), addDays(day, 2), day,
  )!
  return {
    date: day, total_calories: decimal(t.calories), total_protein: decimal(t.protein), total_carbs: decimal(t.carbs),
    total_fat: decimal(t.fat), total_fiber: decimal(t.fiber), workout_count: n,
  }
}

/** Totals of each day with entries, from `since` on. */
export const foodHistory = (ctx: Ctx, uid: number, since: string) =>
  ctx.db.all<{ date: string; calories: number; protein: number; carbs: number; fat: number }>(
    `SELECT logged_on AS date, SUM(calories) AS calories, SUM(protein) AS protein, SUM(carbs) AS carbs, SUM(fat) AS fat
     FROM food_logs WHERE user_id = ? AND logged_on >= ? GROUP BY logged_on ORDER BY logged_on`, uid, since,
  ).map((p) => ({ ...p, calories: decimal(p.calories), protein: decimal(p.protein), carbs: decimal(p.carbs), fat: decimal(p.fat) }))

export const listSavedFoods = (ctx: Ctx, uid: number) =>
  ctx.db.all<SavedFoodRow>(`${SAVED} WHERE user_id = ? ORDER BY name`, uid).map(savedJson)

/** Stars a food. Starring one of the same name and brand again gives the one that is there. */
export function saveFood(ctx: Ctx, uid: number, f: SavedFoodInput) {
  const { changes } = ctx.db.run(
    `INSERT INTO saved_foods (user_id, name, brand, calories, protein, carbs, fat, fiber, serving_size, serving_quantity, serving_unit, barcode, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, name, brand) DO NOTHING`,
    uid, f.name, f.brand, f.calories, f.protein, f.carbs, f.fat, f.fiber, f.serving_size, f.serving_quantity, f.serving_unit, f.barcode, toSql(ctx.now()),
  )
  const food = ctx.db.get<SavedFoodRow>(`${SAVED} WHERE user_id = ? AND name = ? AND brand = ?`, uid, f.name, f.brand)!
  return { food: savedJson(food), created: changes > 0 }
}

export function unsaveFood(ctx: Ctx, uid: number, id: number) {
  if (!ctx.db.run('DELETE FROM saved_foods WHERE id = ? AND user_id = ?', id, uid).changes) throw new ApiError('SAVED_FOOD_NOT_FOUND')
}
