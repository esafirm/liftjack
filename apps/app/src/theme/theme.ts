import { semanticInk, palette, surfaces, type SurfaceTokens } from '@liftjack/shared'

// Light and dark palettes and brand tokens, from @liftjack/shared.

export type ThemeColors = SurfaceTokens

export const palettes: Record<'light' | 'dark', ThemeColors> = surfaces

// The ink that flips with the theme: solid fills, accents, chart lines. A label on it is
// `colors.txInverse`.
export const INK = { light: '#000000', dark: '#ffffff' } as const

const shared = { error: palette.error[500], errorSoft: palette.error[400] }
export const brands = { light: shared, dark: shared } as const

// Re-exported so components import their theme from one place.
export { semanticInk }
