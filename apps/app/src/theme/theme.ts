import { accents, semanticInk, palette, surfaces, type SurfaceTokens } from '@lyftr/shared'

// Light + dark palettes and brand tokens, imported from @lyftr/shared so the two apps
// cannot drift. Web consumes the same values as CSS custom properties (emitted by the
// addBase plugin in web/tailwind.config.ts); this is the RN-shaped view of them.

export type ThemeColors = SurfaceTokens

export const palettes: Record<'light' | 'dark', ThemeColors> = surfaces

// The ink that flips with the theme: solid fills, accents, chart lines. A label on `primary` is
// `colors.txInverse`.
const INK = {
  light: { cyan: '#000000', primary: '#000000', cyanLight: '#000000', cyanEdge: '#404040', violet: '#8a8a8a' },
  dark: { cyan: '#ffffff', primary: '#ffffff', cyanLight: '#ffffff', cyanEdge: '#9a9a9a', violet: '#757575' },
} as const

const shared = {
  gradient: accents.gradient,
  success: palette.success[500],
  successSoft: palette.success[400],
  error: palette.error[500],
  errorSoft: palette.error[400],
  warning: palette.warning[500],
  warningSoft: palette.warning[400],
  // Near-black text for content sitting directly on a solid warning-500 fill (e.g.
  // "Apply all") — a named token instead of a repeated literal, and matches this
  // screen's other warningColor usages routing through brand/useTheme().
  warningText: accents.warningText,
}

export const brands = { light: { ...INK.light, ...shared }, dark: { ...INK.dark, ...shared } } as const

// Ink for a weight change: loss reads green, gain red (zero is the caller's muted text).
export const trendInk = (change: number, mode: 'light' | 'dark') => semanticInk[mode][change < 0 ? 'success' : 'error']

// Re-exported so components import their theme from one place.
export { semanticInk }
