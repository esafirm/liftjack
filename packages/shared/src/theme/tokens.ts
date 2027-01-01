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
  error: { 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c', 800: '#991b1b', DEFAULT: '#ef4444' },
} as const

// Words and icons that carry a status. Only an error has a colour: red, in the rung that clears
// 4.5:1 on each theme's surfaces (alertContrast.test.ts). The rest say it in words.
export const semanticInk = {
  light: { error: palette.error[700], warning: '#000000', success: '#000000', info: '#000000' },
  dark: { error: palette.error[400], warning: '#ffffff', success: '#ffffff', info: '#ffffff' },
} as const

export type SemanticTone = keyof typeof semanticInk['light']

