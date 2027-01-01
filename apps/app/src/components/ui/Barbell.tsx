import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated'
import { AMBIENT, EASING } from '../../theme/motion'
import { useMotion } from '../../lib/useMotion'
import { part } from '../../lib/pageTransition'
import { useTheme } from '../../theme/useTheme'

/** `load` slides the plates on once, `rep` lifts the bar over and over, for a wait. */
export type BarbellMotion = 'none' | 'load' | 'rep'

// Height and width of each plate at scale 1, from the collar out to the end of the bar.
const PLATES = [[104, 14], [104, 14], [68, 10]] as const
const TRAVEL = 150
const LIFT = 16

// A rep: a pull, a hold at the top, and the way down under control.
const STOPS = [0, 0.3, 0.5, 0.85, 1]
const HEIGHT = [0, -LIFT, -LIFT, 0, 0]

function Plate({ index, side, scale, motion }: { index: number; side: -1 | 1; scale: number; motion: BarbellMotion }) {
  const { reduced } = useMotion()
  const plays = motion === 'load' && !reduced
  const on = useSharedValue(plays ? 0 : 1)
  useEffect(() => {
    if (!plays) { on.value = 1; return }
    on.value = withDelay(120 + index * AMBIENT.plateStagger, withTiming(1, { duration: AMBIENT.plate, easing: EASING.enter }))
    return () => cancelAnimation(on)
  }, [index, on, plays])
  const slide = useAnimatedStyle(() => ({
    opacity: Math.min(1, on.value * 3),
    transform: [{ translateX: side * (1 - on.value) * TRAVEL * scale }],
  }))
  const { colors } = useTheme()
  const [height, width] = PLATES[index]
  return <Animated.View style={[{ height: height * scale, width: width * scale, borderRadius: 3, backgroundColor: colors.txPrimary }, slide]} />
}

/** A loaded bar, as wide as what it is in. Decorative: the words beside it say what is going on. */
export function Barbell({ motion = 'none', scale = 1 }: { motion?: BarbellMotion; scale?: number }) {
  const { reduced } = useMotion()
  const reps = motion === 'rep' && !reduced
  const t = useSharedValue(0)
  useEffect(() => {
    if (!reps) { t.value = 0; return }
    t.value = withRepeat(withTiming(1, { duration: AMBIENT.loadingCycle, easing: EASING.linear }), -1)
    return () => cancelAnimation(t)
  }, [reps, t])
  const rep = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(t.value, STOPS, HEIGHT) * scale }] }))

  const end = (side: -1 | 1) => (
    <View className={`items-center ${side < 0 ? 'flex-row-reverse' : 'flex-row'}`} style={{ gap: 3 * scale }}>
      <View className="rounded-[2px] bg-tx-primary" style={{ width: 6 * scale, height: 22 * scale }} />
      {PLATES.map((_, i) => <Plate key={i} index={i} side={side} scale={scale} motion={motion} />)}
      <View style={{ width: 14 * scale }} />
    </View>
  )
  return (
    <View {...part('barbell')} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="w-full" style={{ height: PLATES[0][0] * scale }}>
      <Animated.View style={[{ height: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, rep]}>
        <View className="absolute left-0 right-0 rounded-full bg-tx-muted" style={{ height: 5 * scale }} />
        {end(-1)}
        {end(1)}
      </Animated.View>
    </View>
  )
}
