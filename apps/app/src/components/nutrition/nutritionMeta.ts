import { Coffee, Cookie, Moon, Sun, type LucideIcon } from '../ui/icons'
import { i18n, uiMessage, type FoodLog, type UiMessage } from '@lyftr/shared'

// Meal + macro presentation constants, ported 1:1 from web (Food.tsx / LogFood.tsx +
// utils/macroColors.ts). Web expressed colors as Tailwind text-* classes; on native
// icon/SVG colors must be hex props, so the class names are resolved to their exact
// Tailwind hex values here.

export type Meal = FoodLog['meal']

export const MEALS: readonly Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks']

// A meal outside the list renders blank, not as the raw catalog key.
export const mealLabel = (meal: Meal): string => (MEALS.includes(meal) ? i18n.t(`food.meal.${meal}`) : '')

// A toast that names a meal carries the slug in params.meal and is worded here, at render,
// so a language switch while it is on screen re-translates it.
export const mealMessage = (m: UiMessage): string =>
  uiMessage(m.params?.meal ? { ...m, params: { ...m.params, meal: mealLabel(m.params.meal as Meal) } } : m)

export const MEAL_ICONS: Record<Meal, LucideIcon> = {
  breakfast: Coffee,
  lunch: Sun,
  dinner: Moon,
  snacks: Cookie,
}

// One grey for every meal: its icon and name tell them apart.
export const MEAL_COLORS: Record<Meal, string> = { breakfast: '#8c8c8c', lunch: '#8c8c8c', dinner: '#8c8c8c', snacks: '#8c8c8c' }
// Text on a 10% tint of it, 4.5:1 or better in both themes.
const INK = { light: '#404040', dark: '#bdbdbd' }
const meals = (ink: string): Record<Meal, string> => ({ breakfast: ink, lunch: ink, dinner: ink, snacks: ink })
export const MEAL_INK = { light: meals(INK.light), dark: meals(INK.dark) }

// The ring, chart and mini-bar shades. Re-exported so this module stays the one place nutrition
// screens import their colours from.
export { MACRO_COLORS } from '@lyftr/shared'

// The small protein, carbs and fat figures.
export const MACRO_INK = {
  light: { protein: '#000000', carbs: '#404040', fat: '#666666' },
  dark: { protein: '#ffffff', carbs: '#bdbdbd', fat: '#9a9a9a' },
} as const
