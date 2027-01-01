import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Pencil, Trash2 } from '../../../src/components/ui/icons'
import { useAsyncAction, displayVolume, weightShort, type Workout, workoutDay, calcVolume, countWorkingSets, countsForWeightStats, exerciseDistance, exerciseVolume, formatDay, formatDistance, formatNumber, workoutDistance, uiMessage, useTranslation, type UiMessage } from '@liftjack/shared'
import { compactVolume } from '../../../src/utils/exerciseUtils'
import { AppText, Button, ConfirmSheet, ErrorState, IconButton, DetailPage, Screen, StatTile, deleteConfirmProps } from '../../../src/components/ui'
import { linkProps } from '../../../src/components/ui/link'
import { ExerciseEntry } from '../../../src/components/workouts/ExerciseEntry'
import { client, useSettingsStore } from '../../../src/lib/liftjack'
import { useBreakpoint } from '../../../src/lib/useBreakpoint'
import { SetChip } from '../../../src/components/workouts/SetChip'
import { SupersetList, ReadOnlyRest, supersetPlace } from '../../../src/components/workouts/SupersetReadOnly'
import { useSessionPillInset } from '../../../src/components/workouts/SessionPill'

// Exercise-detail leaf (workouts/exercise/[exerciseId]).
const exercisePath = (exerciseId: number) => `/workouts/exercise/${exerciseId}`


export default function WorkoutDetail() {
  const pillInset = useSessionPillInset()
  const bp = useBreakpoint()
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id: string }>()
  const settings = useSettingsStore((s) => s.settings)
  const fetchSettings = useSettingsStore((s) => s.fetch)
  const wUnit = weightShort(settings.weight_unit)
  const restOn = settings.rest_enabled ?? true

  const [workout, setWorkout] = useState<Workout | null>(null)
  const [loading, setLoading] = useState(true)
  // A UiMessage, not its sentence, so the banner follows a live language switch.
  const [error, setError] = useState<UiMessage | null>(null)
  // Bumping this re-runs the load effect — three lines, rather than restructuring a
  // working effect to gain a retry button.
  const [retryKey, setRetryKey] = useState(0)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const data = await client.workoutAPI.get(Number(id))
        if (!cancelled) setWorkout(data)
      } catch (err) {
        if (!cancelled) setError({ key: 'errors.unknown', cause: err })
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [id, retryKey])

  // Deep links can land here with no history — fall back to the list route.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/workouts'))

  // The catch here just closed up and left the screen unchanged, which is
  // indistinguishable from a tap that never registered. It says why now.
  const remove = useAsyncAction(async () => {
    if (!workout) return
    await client.workoutAPI.delete(workout.id)
    goBack() // list refetches on focus
  }, t('workouts.deleteFailed'))

  if (loading) return <DetailPage loading back={{ onPress: goBack, label: t('common.back') }} statCount={3} />

  if (error || !workout) {
    return (
      <Screen maxWidth="medium">
        <View className="flex-1 py-4">
          <ErrorState
            size="page"
            title={t('workouts.detail.loadFailed')}
            message={error ? uiMessage(error) : t('workouts.detail.gone')}
            onRetry={error ? () => { setError(null); setRetryKey((k) => k + 1) } : undefined}
            secondary={<Button title={t('workouts.detail.backToWorkouts')} variant="secondary" onPress={goBack} />}
          />
        </View>
      </Screen>
    )
  }

  const exs = workout.exercises ?? []
  const totalVolume = displayVolume(calcVolume(workout), wUnit)
  const totalSets = countWorkingSets(workout)
  const distanceM = workoutDistance(workout)
  const durationMin = Math.round(workout.duration / 60)
  const stats: { key: string; label: string; value: string; unit?: string }[] = [
    { key: 'duration', label: t('workouts.detail.duration'), value: formatNumber(durationMin, { decimals: 0, grouped: true }), unit: t('workouts.detail.minutesUnit') },
    { key: 'sets', label: t('workouts.detail.sets'), value: formatNumber(totalSets, { decimals: 0, grouped: true }) },
    ...(totalVolume > 0 || distanceM === 0
      ? [{ key: 'volume', label: t('workouts.detail.volume'), value: totalVolume > 0 ? compactVolume(totalVolume) : '—', unit: totalVolume > 0 ? wUnit : undefined }]
      : []),
    ...(distanceM > 0
      ? [{ key: 'distance', label: t('workouts.detail.distance'), value: formatDistance(distanceM, wUnit) }]
      : []),
  ]
  const perRow = !bp.sm && stats.length === 4 ? 2 : stats.length
  const statRows = Array.from({ length: Math.ceil(stats.length / perRow) }, (_, r) => stats.slice(r * perRow, (r + 1) * perRow))

  return (
    <DetailPage
      inset={pillInset}
      title={workout.name}
      subtitle={formatDay(workoutDay(workout), 'weekdayDate')}
      back={{ onPress: goBack, label: t('common.back') }}
      action={
        <View className="flex-row items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={Pencil}
            title={t('common.edit')}
            accessibilityLabel={t('workouts.detail.editLabel')}
            link={linkProps(`/workouts/${workout.id}/edit`, () => router.push(`/workouts/${workout.id}/edit`))}
          />
          <IconButton
            icon={Trash2}
            label={t('workouts.detail.deleteLabel')}
            variant="danger"
            onPress={() => setConfirming(true)}
            disabled={remove.busy}
          />
        </View>
      }
    >
      {/* Delete confirm — slide-up bottom sheet. */}
      <ConfirmSheet
        {...deleteConfirmProps({ title: t('workouts.deleteConfirmTitle'), name: workout.name })}
        open={confirming}
        busy={remove.busy}
        error={remove.error}
        onConfirm={() => { void remove.run() }}
        onCancel={() => { setConfirming(false); remove.reset() }}
      />

      <View className="gap-5">
          {statRows.map((row, r) => (
            <View key={r} testID={`workout-stats-row-${r}`} className="flex-row gap-4">
              {row.map((stat) => <StatTile key={stat.key} value={stat.value} unit={stat.unit} label={stat.label} />)}
            </View>
          ))}
        </View>

      {workout.notes ? <AppText color="secondary">{workout.notes}</AppText> : null}

      {/* Exercises */}
      {!restOn && (
        <AppText variant="caption" color="muted">{t('common.rest.timerOff')}</AppText>
      )}
      <View>
        <SupersetList rows={exs} restOn={restOn} renderMember={(ex, slot) => {
          const sets = ex.sets ?? []
          const weighted = sets.filter(countsForWeightStats)
          const maxWeightLbs = weighted.length > 0 ? Math.max(...weighted.map((s) => s.weight || 0)) : 0
          const exVol = displayVolume(exerciseVolume(sets), wUnit)
          const exDistance = exerciseDistance(sets)
          const setsSummary = [
            t('common.count.sets', { count: countWorkingSets({ exercises: [ex] }) }),
            ...(exVol > 0 ? [`${formatNumber(exVol, { decimals: 0, grouped: true })} ${wUnit}`] : []),
            ...(exDistance > 0 ? [formatDistance(exDistance, wUnit)] : []),
          ].join(', ')

          return (
            <ExerciseEntry
              key={ex.id ?? ex.exercise_id}
              exercise={ex.exercise}
              exerciseId={ex.exercise_id}
              href={exercisePath(ex.exercise_id)}
              slot={slot}
              place={supersetPlace(exs, slot.index)}
              summary={setsSummary}
              sets={sets.length > 0 ? sets.map((set, i) => (
                <SetChip key={i} set={set} isBest={countsForWeightStats(set) && set.weight === maxWeightLbs && maxWeightLbs > 0} unit={wUnit} />
              )) : null}
              rest={restOn && !slot.grouped && sets.length > 0 ? <ReadOnlyRest place={null} restSeconds={ex.rest_seconds} /> : null}
            />
          )
        }} />
      </View>
    </DetailPage>
  )
}
