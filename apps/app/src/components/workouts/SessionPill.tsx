import { Platform, Pressable, Text, View } from 'react-native'
import { router, usePathname } from 'expo-router'
import { useSettingsStore, useWorkoutSession } from '../../lib/liftjack'
import { useRestTimer } from '../../hooks/useRestTimer'
import { useBreakpoint } from '../../lib/useBreakpoint'
import { part } from '../../lib/pageTransition'
import { interactive } from '../ui/interaction'
import { fmtClock, formatElapsed, sessionProgress, useElapsedSeconds, useTranslation } from '@liftjack/shared'

// The minimized session pill. Floats above the
// tab bar on every screen except: the gym overlay (gym layout, open) and the active
// screen itself (list layout). Tapping opens the gym overlay (gym) or the active
// screen (list). Carries the rest-countdown chip so "rest over" clears while minimized.
// Room a scroller leaves under its last row while the pill floats over the bottom of it, so
// that row can still scroll clear. The one screen without the pill (active) does not ask.
// Selects a boolean, not the session: 29 screens call this and stay mounted under a live workout,
// and selecting the session object re-rendered all of them on every set tick.
export function useSessionPillInset(): number {
  return useWorkoutSession((s) => s.session !== null) ? 72 : 0
}

export function SessionPill() {
  const { t } = useTranslation()
  const session = useWorkoutSession((s) => s.session)
  const openGym = useWorkoutSession((s) => s.openGym)
  const layout = useSettingsStore((s) => s.settings.workout_layout)
  const pathname = usePathname()
  const elapsed = useElapsedSeconds(session?.started_at)
  const { active: resting, paused, done, left } = useRestTimer()
  // Beside the web sidebar there is no bottom bar to clear, and the pill centres on the content.
  const { lg } = useBreakpoint()
  const beside = Platform.OS === 'web' && lg
  // The sidebar publishes its width as --shell-inset (Sidebar.tsx); reading it keeps this in step
  // with ContentColumn's centring rather than a second copy of the number. Not a DimensionValue.
  const inset = beside ? ('var(--shell-inset, 0px)' as unknown as number) : 0

  if (!session) return null
  // Hidden on Today, whose headline and button are this workout, and on the active screen itself (the gym overlay or the list active UI lives
  // there); shown on every other tab as the resume shortcut so a running session is never
  // trapping you on one tab.
  if (pathname === '/workouts/active' || pathname === '/') return null

  const { done: completedSets, total: totalSets } = sessionProgress(session.exercises)

  const handlePress = () => {
    // Both layouts land on the active screen (gym renders its overlay there); openGym keeps
    // the gym flag consistent. navigate, not push: the pill fires from any tab, and push stacks a
    // second active screen on a Workouts tab mid-task; lib/tabStacks decides the rest.
    if (layout === 'gym') openGym()
    router.navigate('/workouts/active')
  }

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: inset, right: 0, bottom: beside ? 24 : 90, zIndex: 40 }} className="items-center">
      <Pressable
        {...part('cta')}
        accessibilityRole="button"
        onPress={handlePress}
        className={`min-h-[52px] flex-row items-center gap-4 rounded-xl bg-primary px-5 active:scale-95 ${interactive('hover:bg-primary-hover')}`}
      >
        <View>
          <Text className="font-sans-semibold text-base text-tx-inverse" numberOfLines={1} style={{ maxWidth: 190 }}>{session.name}</Text>
          <Text className="text-[13px] text-tx-inverse/70">{t('workouts.active.setProgress', { done: completedSets, total: totalSets })}, {formatElapsed(elapsed)}</Text>
        </View>
        {resting ? (
          <Text className="font-sans-semibold text-lg text-tx-inverse" style={{ fontVariant: ['tabular-nums'] }}>
            {done ? t('workouts.rest.label.over') : paused ? t('workouts.rest.label.paused') : fmtClock(left)}
          </Text>
        ) : null}
      </Pressable>
    </View>
  )
}
