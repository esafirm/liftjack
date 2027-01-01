/** NativeWind (Tailwind for RN). Tokens (ported from the retired web app) +
 *  global.css. Surface/text tokens resolve from CSS variables (see global.css) so
 *  they flip between light + dark exactly like the web app; brand colors are
 *  theme-independent literals. */
const breakpoints = require('./src/theme/breakpoints.json')

module.exports = {
  // Class strategy: the .dark class is toggled by NativeWind's colorScheme,
  // driven from useThemeStore in app/_layout.tsx (mirrors web's `.dark` toggle).
  darkMode: 'class',
  content: ['./app/**/*.{js,ts,jsx,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('nativewind/preset')],
  // hover: only under (hover: hover) and (pointer: fine), so a tap in a phone browser does
  // not leave a hover colour stuck on. Native never matches that media query.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      // The same file useBreakpoint reads, so sm:/lg: classes and the hook cannot drift.
      screens: Object.fromEntries(Object.entries(breakpoints).map(([k, v]) => [k, `${v}px`])),
      // Brand fonts (loaded in app/_layout.tsx via @expo-google-fonts). Each WEIGHT is
      // its own family name in Expo, so Tailwind's `font-bold` (fontWeight) does
      // nothing useful with them — weight is picked by choosing the family. These
      // classes exist for the Typography primitives in src/components/ui/Typography.tsx;
      // screens should use those primitives rather than these classes directly.
      fontFamily: {
        display: 'Archivo_600SemiBold',
        'display-heavy': 'Archivo_600SemiBold',
        sans: 'Archivo_400Regular',
        'sans-semibold': 'Archivo_600SemiBold',
        'sans-bold': 'Archivo_600SemiBold',
        'sans-heavy': 'Archivo_600SemiBold',
      },
      colors: {
        // Surfaces + text resolve from CSS vars (global.css) → theme-aware.
        surface: {
          base: 'rgb(var(--surface-base) / <alpha-value>)',
          raised: 'rgb(var(--surface-raised) / <alpha-value>)',
          overlay: 'rgb(var(--surface-overlay) / <alpha-value>)',
          border: 'rgb(var(--surface-border) / <alpha-value>)',
          muted: 'rgb(var(--surface-muted) / <alpha-value>)',
        },
        tx: {
          primary: 'rgb(var(--tx-primary) / <alpha-value>)',
          secondary: 'rgb(var(--tx-secondary) / <alpha-value>)',
          muted: 'rgb(var(--tx-muted) / <alpha-value>)',
          inverse: 'rgb(var(--tx-inverse) / <alpha-value>)',
        },
        focus: 'rgb(var(--focus-ring) / <alpha-value>)',
        // Black and white: 300 to 700 are the ink that flips with the theme, used for tints
        // (brand-500/15), edges and accents.
        brand: {
          50: '#fafafa', 100: '#f0f0f0', 200: '#dedede',
          ...Object.fromEntries([300, 400, 500, 600, 700, 'DEFAULT'].map((k) => [k, 'rgb(var(--primary) / <alpha-value>)'])),
          800: '#2e2e2e', 900: '#1a1a1a',
        },
        // Selected-state borders, dots and marks that carry no label.
        accent: 'rgb(var(--focus-ring) / <alpha-value>)',
        // Solid fills. Their label is text-tx-inverse.
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          hover: 'rgb(var(--primary-hover) / <alpha-value>)',
          pressed: 'rgb(var(--primary-pressed) / <alpha-value>)',
        },
        violet: { 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', DEFAULT: '#8b5cf6' },
        success: { 400: '#4ade80', 500: '#22c55e', DEFAULT: '#22c55e' },
        warning: { 400: '#facc15', 500: '#eab308', DEFAULT: '#eab308' },
        error: { 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c', DEFAULT: '#ef4444' },
      },
    },
  },
  plugins: [],
}
