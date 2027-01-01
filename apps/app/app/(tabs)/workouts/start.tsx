import { useEffect, useState, type ReactNode } from 'react'
import { ActivityIndicator, Platform, Pressable, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { Play } from '../../../src/components/ui/icons'
import type { Program, ProgramDay } from '@liftjack/shared'
import { activeSessionExercisesForDay, sessionNameForDay, defaultWorkoutName, uiMessage, useTranslation, type UiMessage } from '@liftjack/shared'
import { AppText, Button, EmptyState, ErrorState, PageHeader, ResponsiveGrid, Screen, scrollBleed } from '../../../src/components/ui'
import { HeroButton } from '../../../src/components/ui/HeroButton'
import { PRESS, WEB_BUTTON, interactive } from '../../../src/components/ui/interaction'
import { DayPickerSheet, pickProgramDay } from '../../../src/components/programs/DayPickerSheet'
import { client, useWorkoutSession } from '../../../src/lib/liftjack'
import { useBreakpoint } from '../../../src/lib/useBreakpoint'
import { useTheme } from '../../../src/theme/useTheme'
import { useSessionPillInset } from '../../../src/components/workouts/SessionPill'


function ProgramRows({ wide, children }: { wide: boolean; children: ReactNode }) {
  if (wide) return <ResponsiveGrid columns={{ base: 2, md: 2, lg: 2 }} gap={40}>{children}</ResponsiveGrid>
  return <View>{children}</View>
}

function StartRow({ title, hint, onPress }: { title: string; hint: string; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={WEB_BUTTON}
      className={`flex-row items-center gap-3 border-b border-surface-border py-4 ${PRESS.card} ${interactive('hover:bg-surface-muted/40')}`}
    >
      <View className="min-w-0 flex-1">
        <AppText variant="subheading" numberOfLines={1}>{title}</AppText>
        <AppText variant="caption" color="muted">{hint}</AppText>
      </View>
      <Play size={18} color={colors.txPrimary} />
    </Pressable>
  )
}

// An empty workout, a day of a program, or the one in progress.
export default function StartWorkout() {
  const pillInset = useSessionPillInset()
  const { t } = useTranslation()
  const session = useWorkoutSession((s) => s.session)
  const startSession = useWorkoutSession((s) => s.startSession)
  const cancelSession = useWorkoutSession((s) => s.cancelSession)
  const { accent } = useTheme()
  const { lg } = useBreakpoint()
  // Web from lg: the programs sit two to a row.
  const wide = Platform.OS === 'web' && lg

  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(false)
  // A UiMessage, not its sentence, so the banner follows a live language switch.
  const [error, setError] = useState<UiMessage | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const [dayPickFor, setDayPickFor] = useState<Program | null>(null)

  useEffect(() => {
    setLoading(true)
    client.programAPI
      .list()
      .then((data) => setPrograms(data || []))
      .catch((err) => setError({ key: 'errors.unknown', cause: err }))
      .finally(() => setLoading(false))
  }, [retryKey])

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/workouts'))

  const startQuick = () => {
    startSession(defaultWorkoutName(), [])
    router.push('/workouts/active')
  }

  const startFromProgram = (program: Program, day: ProgramDay) => {
    startSession(sessionNameForDay(program, day), activeSessionExercisesForDay(day), program.id, day.id)
    setDayPickFor(null)
    router.push('/workouts/active')
  }

  return (
    <Screen maxWidth="medium">
      <ScrollView style={scrollBleed} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 + pillInset }}>
        <View className="gap-6 py-4">
          <PageHeader back={{ onPress: goBack, label: t('common.goBack') }} title={t('workouts.start.title')} />

          {/* Active session — resume or discard */}
          {session ? (
            <View className="gap-4">
              <View>
                <AppText variant="heading" numberOfLines={2}>{session.name}</AppText>
                <AppText color="muted">{t('workouts.start.inProgress')}</AppText>
              </View>
              <HeroButton title={t('workouts.start.resume')} onPress={() => router.push('/workouts/active')} />
              <Button variant="ghost" title={t('workouts.start.discard')} onPress={() => cancelSession()} />
            </View>
          ) : null}

          <StartRow title={t('workouts.start.quick')} hint={t('workouts.start.quickHint')} onPress={startQuick} />

          {/* Start from Program */}
          <View>
            <AppText variant="heading" className="mb-1">{t('workouts.start.fromProgram')}</AppText>

            {/* Section-scoped: starting an empty workout does not need this list, so
                only the program picker area is replaced. */}
            {error ? (
              <ErrorState
                size="section"
                title={t('programs.list.loadFailed')}
                message={uiMessage(error)}
                onRetry={() => { setError(null); setRetryKey((k) => k + 1) }}
              />
            ) : null}

            {loading ? (
              <View className="flex-row items-center justify-center gap-2 py-12">
                <ActivityIndicator color={accent} />
                <AppText variant="body" color="muted">{t('workouts.start.loadingPrograms')}</AppText>
              </View>
            ) : error ? (
              // The error above already owns this space. Stacking "No programs yet"
              // under it tells a reader with ten programs both that the load failed and
              // that they have none.
              null
            ) : programs.length === 0 ? (
              <EmptyState
                compact
                title={t('workouts.start.noPrograms')}
                action={<Button size="sm" title={t('workouts.start.createFirst')} onPress={() => router.navigate('/programs/new')} />}
              />
            ) : (
              <ProgramRows wide={wide}>
                {programs.map((p) => {
                  const dayCount = p.days?.length ?? 0
                  return (
                    <StartRow
                      key={p.id}
                      title={p.name}
                      hint={dayCount > 0 ? t('common.count.days', { count: dayCount }) : t('workouts.start.noDays')}
                      // A program with no workout days has nothing to start: open it, so a day can be added.
                      onPress={() => pickProgramDay(p, startFromProgram, setDayPickFor, () => router.push(`/programs/${p.id}`))}
                    />
                  )
                })}
              </ProgramRows>
            )}
          </View>
        </View>
      </ScrollView>

      <DayPickerSheet program={dayPickFor} onSelect={startFromProgram} onClose={() => setDayPickFor(null)} />
    </Screen>
  )
}
