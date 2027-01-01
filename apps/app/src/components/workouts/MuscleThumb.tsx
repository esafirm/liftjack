import { memo } from 'react'
import { Platform, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { bodyBack } from 'react-native-body-highlighter/dist/assets/bodyBack'
import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront'
import type { Exercise } from '@liftjack/shared'
import { useTheme } from '../../theme/useTheme'
import { muscleToBodySlugs } from '../../utils/exerciseUtils'

export type Muscles = Pick<Exercise, 'muscle_group'> & Partial<Pick<Exercise, 'secondary_muscles'>>

/** What to draw: one path per tone, and the square of the body they are seen in. */
export interface MuscleFigure {
  side: 'front' | 'back'
  viewBox: string
  rest: string
  secondary: string
  primary: string
}

const ARMS = ['deltoids', 'biceps', 'triceps', 'forearm']
const TRUNK = ['neck', 'trapezius', 'chest', 'upper-back', 'abs', 'obliques', 'lower-back', ...ARMS]

// Squares of the library's drawing (a body is 724 wide and 1448 high) that a 44px box can show. Each
// lists the parts in sight, so a row doesn't draw a whole body to show a calf.
const VIEWS = {
  neck: { x: 212, y: 170, size: 300, parts: ['head', 'hair', 'neck', 'trapezius', 'chest', 'upper-back', 'deltoids'] },
  chest: { x: 137, y: 270, size: 450, parts: TRUNK },
  waist: { x: 142, y: 410, size: 440, parts: [...TRUNK, 'gluteal', 'adductors', 'quadriceps', 'hamstring'] },
  arms: { x: 87, y: 270, size: 550, parts: [...TRUNK, 'hands', 'gluteal', 'adductors', 'quadriceps'] },
  thighs: { x: 172, y: 590, size: 380, parts: ['abs', 'obliques', 'lower-back', 'forearm', 'hands', 'gluteal', 'adductors', 'quadriceps', 'hamstring', 'knees', 'tibialis', 'calves'] },
  shins: { x: 182, y: 930, size: 360, parts: ['adductors', 'quadriceps', 'hamstring', 'knees', 'tibialis', 'calves', 'ankles'] },
}

// The side that shows a part best, and the square it sits in.
const SEEN: Record<string, [side: MuscleFigure['side'], view: keyof typeof VIEWS]> = {
  neck: ['front', 'neck'],
  chest: ['front', 'chest'],
  deltoids: ['front', 'chest'],
  biceps: ['front', 'arms'],
  trapezius: ['back', 'chest'],
  triceps: ['back', 'arms'],
  'upper-back': ['back', 'chest'],
  abs: ['front', 'waist'],
  obliques: ['front', 'waist'],
  forearm: ['front', 'arms'],
  'lower-back': ['back', 'waist'],
  quadriceps: ['front', 'thighs'],
  adductors: ['front', 'thighs'],
  gluteal: ['back', 'thighs'],
  hamstring: ['back', 'thighs'],
  calves: ['back', 'shins'],
}

const BODY = { front: bodyFront, back: bodyBack }

function draw({ muscle_group, secondary_muscles }: Muscles): MuscleFigure | null {
  const primary = muscleToBodySlugs(muscle_group)
  const seen = SEEN[primary[0] ?? '']
  if (!seen) return null
  const [side, view] = seen
  const secondary = (secondary_muscles ?? []).flatMap(muscleToBodySlugs)
  const { x, y, size, parts } = VIEWS[view]
  const figure: MuscleFigure = {
    side,
    // The library draws the back beside the front, 724 to its right.
    viewBox: `${side === 'back' ? x + 724 : x} ${y} ${size} ${size}`,
    rest: '',
    secondary: '',
    primary: '',
  }
  for (const { slug, path } of BODY[side]) {
    if (!slug || !path || !parts.includes(slug)) continue
    const tone = primary.includes(slug) ? 'primary' : secondary.includes(slug) ? 'secondary' : 'rest'
    figure[tone] += [path.common, path.left, path.right].flatMap((d) => d ?? []).join('')
  }
  return figure
}

// A catalog has a few dozen combinations of muscles, so a list draws each once and its rows share it.
const figures = new Map<string, MuscleFigure | null>()

/** The same object for the same muscles, so a memoised row stays as it is. Null when no part of the body stands for them. */
export function muscleFigure(muscles: Muscles): MuscleFigure | null {
  const key = [muscles.muscle_group, ...(muscles.secondary_muscles ?? [])].join('|')
  let figure = figures.get(key)
  if (figure === undefined) {
    figure = draw(muscles)
    figures.set(key, figure)
  }
  return figure
}

const HIDDEN = Platform.OS === 'web' ? { 'aria-hidden': true } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const }

// The part of the body an exercise works, for a row without a picture. Fills its parent. Decorative:
// the row beside it names the exercise, and its page has the full diagram (MuscleDiagram).
export const MuscleThumb = memo(function MuscleThumb({ figure }: { figure: MuscleFigure }) {
  const { colors, accent } = useTheme()
  return (
    <View testID={`muscle-thumb-${figure.side}`} {...HIDDEN} className="h-full w-full">
      <Svg width="100%" height="100%" viewBox={figure.viewBox}>
        <Path d={figure.rest} fill={colors.txMuted} fillOpacity={0.3} />
        {figure.secondary ? <Path d={figure.secondary} fill={accent} fillOpacity={0.45} /> : null}
        <Path d={figure.primary} fill={accent} />
      </Svg>
    </View>
  )
})
