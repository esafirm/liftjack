import { View } from 'react-native'
import { formatRpe, formatSet, useTranslation, type Set as WorkoutSet } from '@liftjack/shared'
import { AppText } from '../ui'

// One logged set on the workout page, written by the fields it holds: the best one in white. A
// warm-up gets a "W" and a spoken label, and is never drawn as the best set.
export function SetChip({ set, isBest, unit }: { set: WorkoutSet; isBest: boolean; unit: string }) {
  const { t } = useTranslation()
  const text = formatSet(set, { unit, t })
  const warmup = !!set.is_warmup
  const best = isBest && !warmup
  const rpe = set.rpe ? t('workouts.set.rpeValue', { value: formatRpe(set.rpe) }) : ''
  const spoken = [warmup ? t('workouts.set.warmup') : '', text, rpe].filter(Boolean).join(', ')
  return (
    <View accessible={warmup || rpe ? true : undefined} accessibilityLabel={warmup || rpe ? spoken : undefined} className="flex-row items-baseline gap-1.5">
      {warmup ? <AppText variant="caption" color="muted">{t('workouts.set.warmupShort')}</AppText> : null}
      <AppText variant={best ? 'bodySemibold' : 'body'} color={best ? 'primary' : 'secondary'} style={{ fontVariant: ['tabular-nums'] }}>{text}</AppText>
      {rpe ? <AppText variant="caption" color="muted" style={{ fontVariant: ['tabular-nums'] }}>{rpe}</AppText> : null}
    </View>
  )
}
