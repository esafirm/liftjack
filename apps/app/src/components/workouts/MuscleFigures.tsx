import { memo, useMemo } from 'react'
import { Platform, View } from 'react-native'
import Body, { type Slug } from 'react-native-body-highlighter'
import { useTheme } from '../../theme/useTheme'
import { part } from '../../lib/pageTransition'
import { muscleToBodySlugs } from '../../utils/exerciseUtils'
import { bodyColors, bodyFill, quietHead } from './bodyFigure'

// The library draws a body 400 * scale high.
const BODY_HEIGHT = 400

export type FigureData = { slug: Slug; intensity: number }[]

/** The muscles worked, as the figure reads them: 2 is a main one, 1 helps. */
export function worked(main: readonly string[], helps: readonly string[]): FigureData {
  const first = new Set(main.flatMap(muscleToBodySlugs))
  const second = new Set(helps.flatMap(muscleToBodySlugs).filter((s) => !first.has(s)))
  return [...[...first].map((slug) => ({ slug: slug as Slug, intensity: 2 })), ...[...second].map((slug) => ({ slug: slug as Slug, intensity: 1 }))]
}

const HIDDEN = Platform.OS === 'web'
  ? { 'aria-hidden': true }
  : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const }

// Front and back side by side, `height` high. A picture only: whatever it says is also in words
// beside it.
export const MuscleFigures = memo(function MuscleFigures({ data, height, gap = 10, colors }: {
  data: FigureData
  height: number
  gap?: number
  /** By intensity, 1 first. Without it: helps, main. */
  colors?: readonly string[]
}) {
  const { isDark } = useTheme()
  const inks = useMemo(() => [...(colors ?? bodyColors(isDark))], [colors, isDark])
  const props = { data: [...data, quietHead(isDark)], scale: height / BODY_HEIGHT, colors: inks, defaultFill: bodyFill(isDark), border: 'none' as const }
  return (
    <View {...HIDDEN} {...part('figure')} className="flex-row justify-center" style={{ gap }}>
      <Body {...props} side="front" />
      <Body {...props} side="back" />
    </View>
  )
})
