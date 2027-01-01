import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import {
  activeSessionExercisesForDay, dayLabel, nextStartableDay, onboarding, planMinutes, sessionNameForDay, sessionProgress, uiMessage,
  useTranslation, type Exercise, type Program, type UiMessage, type Workout,
} from '@lyftr/shared'
import { AppText, Button, ErrorState, Screen, scrollBleed, Skeleton } from '../../src/components/ui'
import { HeroButton } from '../../src/components/ui/HeroButton'
import { PlainRow } from '../../src/components/ui/PlainRow'
import { MuscleFigures, worked } from '../../src/components/workouts/MuscleFigures'
import { YearReviewBanner, useYearReviewBanner } from '../../src/components/yearReview/YearReviewBanner'
import { client, useServerInfo, useSettingsStore, useWorkoutSession } from '../../src/lib/lyftr'
import { haptic } from '../../src/lib/haptics'
import { needsOnboarding } from '../../src/lib/onboarding'
import { usePendingUploads } from '../../src/lib/pendingUploads'
import { useBreakpoint } from '../../src/lib/useBreakpoint'
import { useTheme } from '../../src/theme/useTheme'

// A 200 that is not a list is not an empty list: a proxy in front of the wrong service must not
// read as a new account.
const rows = <T,>(v: T[] | null | undefined): T[] => {
  if (!Array.isArray(v)) throw new Error('unreadable')
  return v
}

type Worked = Partial<Pick<Exercise, 'muscle_group' | 'secondary_muscles'>> | undefined
const figureOf = (exercises: Worked[]) => worked(
  exercises.flatMap((e) => e?.muscle_group ?? []),
  exercises.flatMap((e) => e?.secondary_muscles ?? []),
)

// Today: the one workout that is due, and the button that starts it.
export default function Today() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const { width, height } = useWindowDimensions()
  const { lg } = useBreakpoint()
  const wide = Platform.OS === 'web' && lg
  const settings = useSettingsStore((s) => s.settings)
  const fetchSettings = useSettingsStore((s) => s.fetch)
  const settingsLoaded = useSettingsStore((s) => s.loaded)
  const settingsFailed = useSettingsStore((s) => s.loadFailed)
  const serverInfo = useServerInfo()
  const pending = usePendingUploads()
  const startSession = useWorkoutSession((s) => s.startSession)
  // Plain values, not the session: this screen stays mounted under a live workout.
  const sessionName = useWorkoutSession((s) => s.session?.name ?? null)
  const done = useWorkoutSession((s) => (s.session ? sessionProgress(s.session.exercises).done : 0))
  const total = useWorkoutSession((s) => (s.session ? sessionProgress(s.session.exercises).total : 0))

  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  // Kept as messages, not sentences, so they follow a language switch.
  const [error, setError] = useState<UiMessage | null>(null)
  const [programsError, setProgramsError] = useState<UiMessage | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [pane, setPane] = useState(height)
  const yearReview = useYearReviewBanner()

  const load = useCallback(async () => {
    let failed: UiMessage | null = null
    const [ws, ps] = await Promise.all([
      // Uncaught: it tells a new account from one that cannot be reached.
      client.workoutAPI.list({ limit: 1 }).then(rows),
      client.programAPI.list({ limit: 100 }).then(rows).catch((err) => { failed = { key: 'errors.unknown', cause: err }; return [] as Program[] }),
    ])
    setWorkouts(ws)
    setPrograms(ps)
    setProgramsError(failed)
  }, [])
  const firstLoad = useCallback(() => {
    setError(null)
    setLoading(true)
    load().catch((err) => setError({ key: 'errors.unknown', cause: err })).finally(() => setLoading(false))
  }, [load])

  useEffect(() => { fetchSettings(); firstLoad() }, [fetchSettings, firstLoad])

  // The tab stays mounted: read again when it comes back. A failure keeps what is on screen.
  const focusedOnce = useRef(false)
  useFocusEffect(useCallback(() => {
    if (!focusedOnce.current) { focusedOnce.current = true; return }
    load().catch(() => {})
  }, [load]))
  const refresh = useCallback(async () => {
    setRefreshing(true)
    await load().catch(() => {})
    setRefreshing(false)
  }, [load])

  // A new account is asked a few questions first, once.
  const askFirst = needsOnboarding({
    offered: onboarding(serverInfo),
    settingsLoaded: settingsLoaded && !settingsFailed,
    onboardedAt: settings.onboarded_at,
    dataLoaded: !loading && !error && !programsError,
    workouts: workouts.length,
    programs: programs.length,
    pending: pending.length,
    hasSession: sessionName !== null,
  })
  useEffect(() => { if (askFirst) router.push('/onboarding') }, [askFirst])

  if (error) {
    return (
      <Screen>
        <ErrorState
          size="page"
          title={t('home.loadFailed')}
          message={uiMessage(error)}
          onRetry={firstLoad}
          secondary={<Button variant="secondary" title={t('server.settingsTitle')} onPress={() => router.navigate('/settings')} />}
        />
      </Screen>
    )
  }

  const waiting = (loading || yearReview.pending) && sessionName === null
  const due = nextStartableDay(programs)
  const live = sessionName !== null ? useWorkoutSession.getState().session?.exercises ?? [] : null
  const day = due?.day.exercises ?? []

  const hero = (() => {
    if (live) return {
      title: sessionName ?? '', body: t('today.running', { done, total }), figure: figureOf(live.map((e) => e.exercise)),
      button: t('today.resume'), go: () => router.navigate('/workouts/active'),
    }
    if (due) return {
      title: dayLabel(due.day, due.day.order_index),
      body: t('today.plan', { count: day.length, minutes: planMinutes(due.day, settings.rest_enabled === false ? 0 : settings.rest_seconds_default ?? 90) }),
      figure: figureOf(day.map((e) => e.exercise)),
      button: t('today.start'),
      go: () => {
        startSession(sessionNameForDay(due.program, due.day), activeSessionExercisesForDay(due.day), due.program.id, due.day.id)
        router.navigate('/workouts/active')
      },
    }
    if (programs.length > 0) return { title: t('today.restTitle'), body: t('today.restBody'), figure: [], button: t('today.choose'), go: () => router.navigate('/workouts/start') }
    return { title: t('today.freeTitle'), body: t('today.freeBody'), figure: [], button: t('today.choosePlan'), go: () => router.navigate('/programs') }
  })()

  // As big as it can be with the words, the button and the next row still on screen.
  const figure = <MuscleFigures data={waiting ? [] : hero.figure} height={wide ? Math.min(560, height - 160, (width - 420) / 2) : Math.round(Math.min(384, Math.max(200, height - 460)))} />

  const words = waiting ? (
    <View accessibilityLabel={t('common.loading')} style={{ gap: 12 }}>
      {/* As tall as the words below, so nothing moves when they come. */}
      <Skeleton width={220} height={60} />
      <Skeleton width={180} height={28} />
      <View className="mt-3"><Skeleton height={72} radius={12} /></View>
    </View>
  ) : programsError && !live ? (
    // Without the programs there is no telling what is due.
    <ErrorState title={t('programs.list.loadFailed')} message={uiMessage(programsError)} onRetry={refresh} retrying={refreshing} />
  ) : (
    <View>
      <AppText variant="display" headingLevel={1} numberOfLines={3} style={{ fontSize: hero.title.length > 9 ? 40 : 62, lineHeight: hero.title.length > 9 ? 44 : 64, letterSpacing: hero.title.length > 9 ? -1.2 : -2.5 }}>{hero.title}</AppText>
      <AppText color="muted" className="mb-6 mt-2 text-lg">{hero.body}</AppText>
      <HeroButton title={hero.button} onPress={() => { haptic.commit(); hero.go() }} />
    </View>
  )

  const more = (
    <View>
      {waiting || live || due || programs.length === 0 ? <PlainRow label={t('today.other')} href="/workouts/start" /> : null}
      <PlainRow label={t('today.history')} href="/workouts" />
      <PlainRow label={t('today.programs')} href="/programs" />
      <PlainRow label={t('today.exercises')} href="/workouts/exercises" />
      <PlainRow label={t('today.settings')} href="/settings" />
      <YearReviewBanner state={yearReview} />
    </View>
  )

  return (
    <Screen maxWidth="wide" className="px-7">
      <ScrollView
        style={scrollBleed}
        showsVerticalScrollIndicator={false}
        onLayout={(e) => setPane(e.nativeEvent.layout.height)}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.txPrimary} colors={[colors.txPrimary]} />}
      >
        {wide ? (
          <View className="flex-row items-center gap-16" style={{ minHeight: pane - 24 }}>
            <View className="flex-1 items-center">{figure}</View>
            <View className="flex-1 gap-8 py-10">{words}{more}</View>
          </View>
        ) : (
          <>
            <View className="justify-end pb-3 pt-4" style={{ minHeight: pane - 44 }}>
              <View className="flex-1 justify-center pb-4">{figure}</View>
              {words}
            </View>
            {more}
          </>
        )}
      </ScrollView>
    </Screen>
  )
}
