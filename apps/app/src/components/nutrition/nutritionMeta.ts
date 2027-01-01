import { i18n, uiMessage, type FoodLog, type UiMessage } from '@liftjack/shared'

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

// The ring, chart and mini-bar shades. Re-exported so this module stays the one place nutrition
// screens import their colours from.
export { MACRO_COLORS } from '@liftjack/shared'
