import { useEffect } from 'react'
import { View } from 'react-native'
import { sessionProgress, useTranslation } from '@lyftr/shared'
import { AppText, IconButton } from '../ui'
import { Info, X } from '../ui/icons'
import { useTheme } from '../../theme/useTheme'
import { useWorkoutSession } from '../../lib/lyftr'
import { useFirstWorkoutGuide, type GuideStep } from '../../lib/firstWorkout'

// One hint at a time during the first workout: how to log a set until one is logged, the rest
// timer while it first runs, and Finish when every set is done. The set's hint is only for a
// screen that has sets on it. The live region stays mounted, so each hint is read out.
export function FirstWorkoutHint({ gym = false, onSets = true }: { gym?: boolean; onSets?: boolean }) {
  const { t } = useTranslation()
  const { accent } = useTheme()
  const open = useFirstWorkoutGuide((s) => s.open)
  const load = useFirstWorkoutGuide((s) => s.load)
  const dismiss = useFirstWorkoutGuide((s) => s.dismiss)
  const workout = useWorkoutSession((s) => s.session?.client_id ?? s.session?.started_at)
  const started = useWorkoutSession((s) => !!s.session?.exercises.some((e) => e.sets.some((x) => x.completed)))
  const allDone = useWorkoutSession((s) => {
    const { done, total } = sessionProgress(s.session?.exercises ?? [])
    return total > 0 && done === total
  })
  const resting = useWorkoutSession((s) => s.restEndsAt != null || s.restPausedRemainingMs != null)

  useEffect(() => { if (workout) void load() }, [workout, load])

  const step: GuideStep | null =
    resting && open.includes('rest') ? 'rest'
      : allDone && open.includes('finish') ? 'finish'
        : !started && onSets && open.includes('set') ? 'set'
          : null

  // A hint whose moment has passed does not come back.
  useEffect(() => { if (started) dismiss('set') }, [started, dismiss])
  useEffect(() => {
    if (step !== 'rest') return
    return () => { if (!isResting()) dismiss('rest') }
  }, [step, dismiss])

  if (open.length === 0) return null
  return (
    <View role="status" accessibilityLiveRegion="polite">
      {step ? (
        <View className="my-2 flex-row items-center gap-2 rounded-xl border border-brand-500/20 bg-brand-500/10 py-1 pl-3">
          <Info size={16} color={accent} />
          <AppText variant="caption" color="secondary" className="min-w-0 flex-1 py-1">
            {t(step === 'set' && gym ? 'workouts.firstWorkout.setGym' : `workouts.firstWorkout.${step}`)}
          </AppText>
          <IconButton icon={X} label={t('workouts.firstWorkout.dismiss')} onPress={() => dismiss(step)} size="lg" />
        </View>
      ) : null}
    </View>
  )
}

const isResting = () => {
  const s = useWorkoutSession.getState()
  return s.restEndsAt != null || s.restPausedRemainingMs != null
}
