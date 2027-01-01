import { Pressable, Text, View } from 'react-native'
import { formatSet, isSetEmpty, useTranslation, type ActiveSessionSet, type HistorySet } from '@liftjack/shared'
import { AppText } from '../ui'
import { History } from '../ui/icons'
import { WEB_BUTTON, interactive } from '../ui/interaction'
import { useTheme } from '../../theme/useTheme'

// What this set was last time. While nothing is entered yet it is a button that logs the same
// numbers. Both forms are one height, so the rows below stay put as the set is filled in.
export function LastTimeLine({ set, last, unit, setLabel, exerciseName, onRepeat, center = false }: {
  set: ActiveSessionSet
  last: HistorySet
  unit: string
  setLabel: string
  exerciseName: string
  onRepeat: () => void
  center?: boolean
}) {
  const { t } = useTranslation()
  const { colors, accent } = useTheme()
  const value = t('workouts.lastTime.value', { set: formatSet(last, { unit, t }) })
  const row = `min-h-11 flex-row items-center gap-2 px-3 ${center ? 'justify-center' : ''}`
  const text = (
    <>
      <History size={14} color={colors.txMuted} />
      <AppText variant="caption" color="muted" className="flex-shrink" style={{ fontVariant: ['tabular-nums'] }}>{value}</AppText>
    </>
  )
  if (!isSetEmpty(set)) return <View className={row}>{text}</View>
  return (
    <Pressable
      onPress={onRepeat}
      accessibilityRole={WEB_BUTTON}
      accessibilityLabel={t('workouts.lastTime.repeatLabel', { value, set: setLabel, name: exerciseName })}
      className={`${row} active:opacity-60 ${interactive('rounded-lg hover:bg-surface-muted')}`}
    >
      {text}
      <Text className="font-sans-semibold text-xs" style={{ color: accent }}>{t('workouts.lastTime.repeat')}</Text>
    </Pressable>
  )
}
