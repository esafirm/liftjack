import { Pressable, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'
import { Check } from '../ui/icons'
import { PRESS, interactive } from '../ui/interaction'
import { DURATION, EASING } from '../../theme/motion'
import { useMotion } from '../../lib/useMotion'
import { useTheme } from '../../theme/useTheme'

interface Props {
  completed: boolean
  /** The set to do next: its ring is bright. */
  next: boolean
  onPress: () => void
  label: string
  narrow: boolean
}

// The "complete set" check of a live set row. Ticking a set bumps the icon 1 -> 1.15 -> 1 over
// DURATION.base; pressing a done set, prop changes and reduced motion do not.
export function SetCheck({ completed, next, onPress, label, narrow }: Props) {
  const { colors } = useTheme()
  const motion = useMotion()
  const scale = useSharedValue(1)

  // Driven by the person's own tap, never by the prop: rows are keyed by index, so deleting or
  // reordering a set makes a neighbour's `completed` flip without anyone ticking it.
  const press = () => {
    if (!completed && !motion.reduced) {
      const half = DURATION.base / 2
      scale.value = withSequence(
        withTiming(1.15, { duration: half, easing: EASING.enter }),
        withTiming(1, { duration: half, easing: EASING.enter }),
      )
    }
    onPress()
  }

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  return (
    <Pressable
      onPress={press}
      className={`h-11 ${narrow ? 'w-11' : 'w-12'} items-center justify-center ${PRESS.control} ${interactive('hover:opacity-80', { inset: true })}`}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Animated.View style={iconStyle}>
        <View className={`h-7 w-7 items-center justify-center rounded-full border-2 ${completed ? 'border-primary bg-primary' : next ? 'border-primary' : 'border-tx-muted'}`}>
          {completed ? <Check size={16} strokeWidth={3} color={colors.txInverse} /> : null}
        </View>
      </Animated.View>
    </Pressable>
  )
}
