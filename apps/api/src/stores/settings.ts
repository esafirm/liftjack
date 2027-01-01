import type { Ctx } from '../context.ts'
import { toJson, toSql } from '../time.ts'

export type Settings = {
  user_id: number
  weight_unit: 'lbs' | 'kg'
  calorie_target: number
  protein_target: number
  carb_target: number
  fat_target: number
  timezone: string
  display_name: string
  hide_weight: boolean
  hide_food: boolean
  /** When the person finished or skipped the introduction, or null. */
  onboarded_at: string | null
}
/** What a PUT may hold. What it leaves out stays as it is. */
export type SettingsChange = Partial<Omit<Settings, 'user_id' | 'weight_unit' | 'onboarded_at'>> & { weight_unit?: string; onboarded?: boolean }

const COLS = 'user_id, weight_unit, calorie_target, protein_target, carb_target, fat_target, timezone, display_name, hide_weight, hide_food, onboarded_at'
type Row = Omit<Settings, 'hide_weight' | 'hide_food'> & { hide_weight: number; hide_food: number }

/** The same as the column defaults, for an account with no row yet. */
const defaults = (uid: number): Settings => ({
  user_id: uid, weight_unit: 'lbs', calorie_target: 2000, protein_target: 150, carb_target: 250, fat_target: 65,
  timezone: 'UTC', display_name: '', hide_weight: false, hide_food: false, onboarded_at: null,
})

export function settingsOf(ctx: Ctx, uid: number): Settings {
  const r = ctx.db.get<Row>(`SELECT ${COLS} FROM user_settings WHERE user_id = ?`, uid)
  return r
    ? { ...r, hide_weight: r.hide_weight === 1, hide_food: r.hide_food === 1, onboarded_at: r.onboarded_at && toJson(r.onboarded_at) }
    : defaults(uid)
}

const flag = (b: boolean | undefined) => (b === undefined ? null : Number(b))

export function changeSettings(ctx: Ctx, uid: number, c: SettingsChange): Settings {
  return ctx.db.tx(() => {
    ctx.db.run('INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)', uid)
    ctx.db.run(
      `UPDATE user_settings SET
         weight_unit = COALESCE(?, weight_unit), calorie_target = COALESCE(?, calorie_target),
         protein_target = COALESCE(?, protein_target), carb_target = COALESCE(?, carb_target),
         fat_target = COALESCE(?, fat_target), timezone = COALESCE(?, timezone),
         display_name = COALESCE(?, display_name), hide_weight = COALESCE(?, hide_weight),
         hide_food = COALESCE(?, hide_food), onboarded_at = COALESCE(onboarded_at, ?)
       WHERE user_id = ?`,
      c.weight_unit ?? null, c.calorie_target ?? null, c.protein_target ?? null, c.carb_target ?? null,
      c.fat_target ?? null, c.timezone ?? null, c.display_name ?? null, flag(c.hide_weight),
      flag(c.hide_food), c.onboarded ? toSql(ctx.now()) : null, uid)
    return settingsOf(ctx, uid)
  })
}
