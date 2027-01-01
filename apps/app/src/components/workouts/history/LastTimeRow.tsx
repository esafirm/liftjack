import { Pressable, View } from 'react-native'
import { daysBetween, formatNumber, formatSets, todayStr, useTranslation, workoutDay, type ExerciseWorkoutEntry } from '@liftjack/shared'
import { AppText, interactive, linkProps } from '../../ui'
import { ChevronRight } from '../../ui/icons'
import { useTheme } from '../../../theme/useTheme'
import { openWorkout, workoutHref } from './WorkoutRow'

// "today", "yesterday", "7 days ago": the gap between the workout's own day and the reader's today.
export function useAgo(day: string): string {
  const { t } = useTranslation()
  const n = daysBetween(day, todayStr())
  if (n === 0) return t('exercises.history.today')
  if (n === 1) return t('exercises.history.yesterday')
  return t('exercises.history.daysAgo', { count: n, amount: formatNumber(n, { decimals: 0 }) })
}

// The most recent workout with this exercise, one tap from opening it.
export function LastTimeRow({ entry, unit, bodyweight }: { entry: ExerciseWorkoutEntry; unit: string; bodyweight: boolean }) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const when = useAgo(workoutDay(entry))
  const label = t('exercises.history.lastTime', { when })
  const sets = formatSets(entry.sets, unit, bodyweight)
  return (
    <Pressable
      {...linkProps(workoutHref(entry.workout_id), () => openWorkout(entry.workout_id))}
      accessibilityLabel={`${label}. ${sets}. ${t('exercises.history.openWorkout')}`}
      className={`min-h-[72px] flex-row items-center gap-3 border-y border-surface-border py-3 active:opacity-70 ${interactive('hover:bg-surface-muted')}`}
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <AppText variant="caption" color="muted">{label}</AppText>
        <AppText variant="subheading" style={{ fontVariant: ['tabular-nums'] }}>{sets}</AppText>
      </View>
      <ChevronRight size={18} color={colors.txMuted} />
    </Pressable>
  )
}
