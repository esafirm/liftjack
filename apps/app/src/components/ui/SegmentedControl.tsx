import { useEffect, useRef, useState } from 'react'
import { Platform, Pressable, Text, View, type LayoutChangeEvent } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { haptic } from '../../lib/haptics'
import { useMotion } from '../../lib/useMotion'
import { COMPACT_MAX_FONT_SCALE, interactive, TOUCH_MIN } from './interaction'

interface Option<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  options: readonly Option<T>[] | Option<T>[]
  value: T
  onChange: (v: T) => void
  size?: 'sm' | 'md'
  className?: string
  /** Where the chosen option is, for a row that scrolls. */
  onPlaced?: (x: number) => void
  /** Shown but not pressable (a control that waits on another choice); each option says so. */
  disabled?: boolean
}

// Plain words in a row with a line under the chosen one, which slides to the next choice.
export function SegmentedControl<T extends string>({ options, value, onChange, size = 'md', className = '', disabled = false, onPlaced }: Props<T>) {
  const { reduced } = useMotion()
  const [boxes, setBoxes] = useState<Record<string, { x?: number; width?: number }>>({})
  const { x: left, width: wide } = boxes[value] ?? {}
  const x = useSharedValue(0)
  const width = useSharedValue(0)
  const placed = useRef(false)
  useEffect(() => {
    if (left === undefined || wide === undefined) return
    // The first place is where the line starts, not somewhere it travels to.
    const spring = (to: number) => (placed.current && !reduced ? withSpring(to, { duration: 380, dampingRatio: 0.82 }) : to)
    x.value = spring(left)
    width.value = spring(wide)
    placed.current = true
    onPlaced?.(left)
  }, [left, wide, reduced, x, width, onPlaced])
  const line = useAnimatedStyle(() => ({ width: width.value, transform: [{ translateX: x.value }] }))
  // The line is as wide as the word, which a narrow tab ("7d") is wider than.
  const measure = (side: 'x' | 'width', v: T) => (e: LayoutChangeEvent) => {
    const size = e.nativeEvent.layout[side]
    setBoxes((b) => (b[v]?.[side] === size ? b : { ...b, [v]: { ...b[v], [side]: size } }))
  }
  const measureX = (v: T) => measure('x', v)
  const measureWidth = (v: T) => measure('width', v)
  return (
    <View className={`flex-row ${size === 'sm' ? 'gap-4' : 'gap-6'} ${className}`} style={disabled ? { opacity: 0.5 } : undefined}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            // react-native-web does not turn accessibilityState into DOM attributes, and
            // aria-selected is not valid on a button, so the chosen option is a pressed toggle.
            {...(Platform.OS === 'web' ? { 'aria-pressed': active } : {})}
            onPress={() => {
              if (active) return
              haptic.select()
              onChange(opt.value)
            }}
            onLayout={measureX(opt.value)}
            style={{ minHeight: TOUCH_MIN, minWidth: TOUCH_MIN }}
            className={`items-start justify-center ${active ? '' : 'active:opacity-60'} ${interactive(active ? '' : 'hover:opacity-80', { disabled })}`}
          >
            <Text
              onLayout={measureWidth(opt.value)}
              maxFontSizeMultiplier={COMPACT_MAX_FONT_SCALE}
              numberOfLines={1}
              className={`font-sans-semibold ${size === 'sm' ? 'text-[15px]' : 'text-[17px]'} ${active ? 'text-tx-primary' : 'text-tx-muted'}`}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
      <Animated.View style={[{ position: 'absolute', left: 0, bottom: 4, height: 2, pointerEvents: 'none' }, line]}>
        <View className="h-full w-full bg-accent" />
      </Animated.View>
    </View>
  )
}
