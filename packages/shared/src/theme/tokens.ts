// Design tokens — the single definition of every colour the two apps draw with.
//
// Consumers:
//   apps/app/src/theme/theme.ts → imports `surfaces` and `palette` directly
//   the NativeWind config     → `palette` becomes Tailwind colours
//
// This file must stay dependency-free. The Tailwind config deep-imports it rather
// than going through the package index, so that loading the config doesn't
// drag axios, zustand and the API client into the build tooling.

export type SurfaceTokens = {
  base: string
  raised: string
  overlay: string
  border: string
  muted: string
  txPrimary: string
  txSecondary: string
  txMuted: string
  txInverse: string
}

export const surfaces: Record<'light' | 'dark', SurfaceTokens> = {
  light: {
    base: '#ffffff',
    raised: '#ffffff',
    overlay: '#f2f2f2',
    border: '#dedede',
    muted: '#f2f2f2',
    txPrimary: '#000000',
    txSecondary: '#404040',
    txMuted: '#666666',
    txInverse: '#ffffff',
  },
  dark: {
    base: '#000000',
    raised: '#000000',
    overlay: '#171717',
    border: '#2e2e2e',
    muted: '#212121',
    txPrimary: '#ffffff',
    txSecondary: '#bdbdbd',
    txMuted: '#9a9a9a',
    txInverse: '#000000',
  },
}

// Theme-independent: these read the same on either surface.
export const palette = {
  // The app is black and white, so its brand is a ramp of greys. What must flip with the theme (the
  // solid button, accents) is in apps/app's theme.ts and global.css, not here.
  brand: {
    50: '#fafafa', 100: '#f0f0f0', 200: '#dedede', 300: '#c2c2c2', 400: '#9e9e9e',
    500: '#808080', 600: '#666666', 700: '#4a4a4a', 800: '#2e2e2e', 900: '#1a1a1a',
    DEFAULT: '#808080',
  },
  violet: { 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', DEFAULT: '#8b5cf6' },
  success: { 400: '#4ade80', 500: '#22c55e', 800: '#166534', DEFAULT: '#22c55e' },
  warning: { 400: '#facc15', 500: '#eab308', 800: '#854d0e', DEFAULT: '#eab308' },
  error: { 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c', 800: '#991b1b', DEFAULT: '#ef4444' },
} as const

export const accents = {
  // Accents and links on light surfaces.
  cyanEdge: '#1a1a1a',
  cyanEdgeDeep: '#1a1a1a',
  // Near-black text on a solid warning-500 fill (e.g. "Apply all"), where both white
  // and the normal text colour fail contrast.
  warningText: '#1a1400',
  gradient: ['#1a1a1a', '#000000'] as const,
} as const

// THE RULE: text on a tinted feedback surface must clear WCAG AA (4.5:1) against that
// tint, in BOTH themes. alertContrast.test.ts fails the build if any pair below does not.
//
// The 400s were used for this originally, copied from web's .alert-* classes where they
// sit on a dark surface and read fine. Mobile is light-first and web has a light theme,
// and on a white card the same pairing measures 2.4:1 for error and 1.4:1 for warning.
// Every alert in both apps was below AA in a theme a user can actually be in.
//
// No single rung clears both themes - that is why this is a pair rather than a constant.
// The light values are the lightest rungs that pass on both the /10 and /20 tints.
// Same shape as `accent`: darker on light, lighter on dark.
export const semanticInk = {
  light: {
    error: palette.error[700],
    warning: palette.warning[800],
    success: palette.success[800],
    info: accents.cyanEdgeDeep,
  },
  dark: {
    error: palette.error[400],
    warning: palette.warning[400],
    success: palette.success[400],
    info: '#ffffff',
  },
} as const

export type SemanticTone = keyof typeof semanticInk['light']

export const GRADIENT_CSS = `linear-gradient(135deg, ${accents.gradient[0]} 0%, ${accents.gradient[1]} 100%)`

// Surface tokens as the CSS custom properties web consumes. The var names are part of
// the contract with index.css and tailwind.config.ts's `var(--...)` colour aliases —
// they are spelled once, here.
export function cssVars(mode: 'light' | 'dark'): Record<string, string> {
  const s = surfaces[mode]
  return {
    '--surface-base': s.base,
    '--surface-raised': s.raised,
    '--surface-overlay': s.overlay,
    '--surface-border': s.border,
    '--surface-muted': s.muted,
    '--tx-primary': s.txPrimary,
    '--tx-secondary': s.txSecondary,
    '--tx-muted': s.txMuted,
    '--tx-inverse': s.txInverse,
    '--alert-error': semanticInk[mode].error,
    '--alert-warning': semanticInk[mode].warning,
    '--alert-success': semanticInk[mode].success,
    '--alert-info': semanticInk[mode].info,
    'color-scheme': mode,
  }
}
