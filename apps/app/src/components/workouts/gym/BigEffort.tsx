import { useEffect, useState } from 'react'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { MAX_DURATION_SECONDS, formatDuration, useTranslation } from '@liftjack/shared'
import { interactive } from '../../ui/interaction'

const TABULAR = { fontVariant: ['tabular-nums' as const] }

/** The size a number can have and still fit beside its unit, read from a step away. */
export function useBigSize() {
  const { width, height } = useWindowDimensions()
  const room = Math.min(1, width / 390, Math.max(0.6, height / 760))
  return (text: string, most = 106) => Math.round(Math.min(most, text.length <= 5 ? 106 : text.length === 6 ? 88 : 68) * room)
}

// The set's numbers, as the button that changes them.
export function BigEffort({ parts, label, onPress, since, base = 0 }: {
  parts: { value: string; unit: string }[]
  label: string
  onPress: () => void
  /** When a set stopwatch started; its clock then takes the place of the numbers. */
  since?: number
  base?: number
}) {
  const size = useBigSize()
  if (since != null) return <RunningClock since={since} base={base} />
  const [first, ...rest] = parts
  const px = size(first.value)
  return (
    <Pressable testID="gym-effort" onPress={onPress} accessibilityRole="button" accessibilityLabel={label} className={`self-start active:opacity-60 ${interactive('hover:opacity-80')}`}>
      <View className="flex-row items-baseline">
        <Text className="font-sans-semibold text-tx-primary" style={[{ fontSize: px, lineHeight: px * 1.02, letterSpacing: px * -0.05, marginLeft: px * -0.04 }, TABULAR]}>{first.value}</Text>
        {first.unit ? <Text className="ml-3 font-sans-semibold text-tx-primary" style={{ fontSize: px * 0.31 }}>{first.unit}</Text> : null}
      </View>
      {rest.map((p) => (
        <Text key={p.unit} className="mt-1 font-sans-semibold text-tx-primary" style={[{ fontSize: Math.min(40, px * 0.4), lineHeight: Math.min(46, px * 0.46), letterSpacing: -0.6 }, TABULAR]}>{`${p.value} ${p.unit}`.trim()}</Text>
      ))}
    </Pressable>
  )
}

// Elapsed is worked out from the stamp at each tick. A timer, not a live region, so nothing is
// announced each second.
function RunningClock({ since, base }: { since: number; base: number }) {
  const { t } = useTranslation()
  const size = useBigSize()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [since])
  const clock = formatDuration(Math.min(MAX_DURATION_SECONDS, base + Math.max(0, Math.round((now - since) / 1000))))
  const px = size(clock)
  return (
    <Text testID="gym-running-clock" accessibilityRole="timer" accessibilityLabel={`${t('gym.labels.time')} ${clock}`} className="font-sans-semibold text-tx-primary" style={[{ fontSize: px, lineHeight: px * 1.02, letterSpacing: px * -0.05 }, TABULAR]}>
      {clock}
    </Text>
  )
}
