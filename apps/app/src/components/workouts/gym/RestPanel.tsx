import { Pressable, Text, View } from 'react-native'
import { fmtClock, useTranslation } from '@liftjack/shared'
import { AppText } from '../../ui'
import { HeroButton } from '../../ui/HeroButton'
import { WEB_BUTTON, interactive } from '../../ui/interaction'
import { useRestTimer } from '../../../hooks/useRestTimer'
import { useWorkoutSession } from '../../../lib/liftjack'
import { useBigSize } from './BigEffort'

// The countdown between sets. Its own component, so a tick draws this and not the whole screen.
// Tapping the clock pauses it.
export function RestPanel({ onSkip }: { onSkip: () => void }) {
  const { t } = useTranslation()
  const adjustRest = useWorkoutSession((s) => s.adjustRest)
  const pauseRest = useWorkoutSession((s) => s.pauseRest)
  const resumeRest = useWorkoutSession((s) => s.resumeRest)
  const { paused, done, left } = useRestTimer()
  const clock = fmtClock(left)
  const px = useBigSize()(clock, 118)
  const step = (by: number, name: string) => (
    <Pressable onPress={() => adjustRest(by)} accessibilityRole={WEB_BUTTON} accessibilityLabel={name} className={`h-11 min-w-14 items-center justify-center rounded-lg active:opacity-60 ${interactive('hover:bg-surface-muted')}`}>
      <Text className="font-sans text-lg text-tx-muted" style={{ fontVariant: ['tabular-nums'] }}>{by > 0 ? `+${by}` : `−${-by}`}</Text>
    </Pressable>
  )
  return (
    <View testID="gym-rest">
      <View className="min-h-11 flex-row items-center justify-between">
        <AppText color="muted" className="text-lg">{t(done ? 'gym.lift.over' : paused ? 'gym.lift.paused' : 'gym.lift.rest')}</AppText>
        {done ? null : <View className="-mr-3 flex-row">{step(-15, t('workouts.rest.shorten'))}{step(15, t('workouts.rest.extend'))}</View>}
      </View>
      <Pressable
        onPress={paused ? resumeRest : pauseRest}
        disabled={done}
        accessibilityRole="button"
        accessibilityLabel={`${t(paused ? 'workouts.rest.resume' : 'workouts.rest.pause')}, ${t('gym.lift.clock', { time: clock })}`}
        className={`self-start active:opacity-60 ${paused ? 'opacity-50' : ''}`}
      >
        <Text className="font-sans-semibold text-tx-primary" style={{ fontSize: px, lineHeight: px * 1.05, letterSpacing: px * -0.05, marginLeft: px * -0.04, fontVariant: ['tabular-nums'] }}>{clock}</Text>
      </Pressable>
      <View className="mt-7"><HeroButton title={t(done ? 'gym.lift.go' : 'gym.lift.skip')} quiet={!done} onPress={onSkip} /></View>
    </View>
  )
}
