import { useThemeStore } from '../lib/liftjack'
import { brands, INK, palettes } from './theme'

// One hook for all theming: current mode, the resolved color palette (for inline styles
// and gradients), brand tokens and the accent ink.
export function useTheme() {
  const mode = useThemeStore((s) => s.mode)
  const toggle = useThemeStore((s) => s.toggle)
  const setMode = useThemeStore((s) => s.setMode)
  const isDark = mode === 'dark'
  return {
    mode,
    isDark,
    colors: palettes[mode],
    brand: brands[mode],
    accent: INK[mode],
    toggle,
    setMode,
  }
}
