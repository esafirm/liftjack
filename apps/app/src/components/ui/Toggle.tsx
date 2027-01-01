import { useEffect } from 'react'
import { Platform, Pressable } from 'react-native'
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { haptic } from '../../lib/haptics'
import { useTheme } from '../../theme/useTheme'
import { useMotion } from '../../lib/useMotion'
import { interactive } from './interaction'

interface Props {
  value: boolean
  onValueChange: (next: boolean) => void
  disabled?: boolean
  accessibilityLabel?: string
}

const TRACK = { width: 52, height: 32, radius: 16 }
const KNOB = 24
const INSET = 4
const TRAVEL = TRACK.width - KNOB - INSET * 2

// The app's boolean control, drawn here because the platform Switch is a small slider on web whose
// knob hangs over its track.
export function Toggle({ value, onValueChange, disabled = false, accessibilityLabel }: Props) {
  const { colors, accent } = useTheme()
  const { reduced } = useMotion()
  const at = useSharedValue(value ? 1 : 0)
  useEffect(() => {
    const to = value ? 1 : 0
    at.value = reduced ? to : withSpring(to, { duration: 320, dampingRatio: 0.75 })
  }, [value, reduced, at])
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(at.value, [0, 1], [colors.border, accent]) }))
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: at.value * TRAVEL }],
    backgroundColor: interpolateColor(at.value, [0, 1], ['#ffffff', colors.txInverse]),
  }))
  return (
    <Pressable
      role="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      {...(Platform.OS === 'web' ? { 'aria-checked': value } : {})}
      disabled={disabled}
      onPress={() => {
        haptic.select()
        onValueChange(!value)
      }}
      // 32px of track in a 44px target.
      style={{ paddingVertical: 6, marginVertical: -6 }}
      className={`rounded-full ${disabled ? 'opacity-40' : ''} ${interactive('', { disabled })}`}
    >
      <Animated.View style={[{ width: TRACK.width, height: TRACK.height, borderRadius: TRACK.radius, padding: INSET }, track]}>
        <Animated.View style={[{ width: KNOB, height: KNOB, borderRadius: KNOB / 2 }, knob]} />
      </Animated.View>
    </Pressable>
  )
}
