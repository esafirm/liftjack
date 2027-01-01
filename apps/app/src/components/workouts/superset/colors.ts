import { useTheme } from '../../../theme/useTheme'

export interface GroupColors {
  /** Fill for the icon square, tags and the current-round dot. White text sits on it at 4.5:1 or better. */
  solid: string
  /** Block border. */
  border: string
  /** Header and pill background. */
  tint: string
  /** Text and icons drawn on `tint` or on the card surface. */
  ink: string
}

const LIGHT: GroupColors[] = [
  { solid: '#000000', border: '#8c8c8c', tint: '#f2f2f2', ink: '#000000' },
  { solid: '#666666', border: '#c2c2c2', tint: '#f2f2f2', ink: '#404040' },
]
const DARK: GroupColors[] = [
  { solid: '#4a4a4a', border: '#8c8c8c', tint: '#1c1c1c', ink: '#ffffff' },
  { solid: '#666666', border: '#4a4a4a', tint: '#1c1c1c', ink: '#bdbdbd' },
]

// Two greys, alternating. Shade is never the only cue: the
// letter is always drawn beside it.
export function groupColors(colorIndex: number, isDark: boolean): GroupColors {
  const set = isDark ? DARK : LIGHT
  return set[((colorIndex % set.length) + set.length) % set.length]
}

export function useGroupColors(colorIndex: number): GroupColors {
  const { isDark } = useTheme()
  return groupColors(colorIndex, isDark)
}
