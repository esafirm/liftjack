import { useCallback, useEffect, useRef, useState } from 'react'
import { ScrollView, View, type ScrollViewInstance } from 'react-native'
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router'
import { Check, Pencil, Trash2, X } from '../../../src/components/ui/icons'
import { useAsyncAction,
  activeSessionExercisesForDay, allExercises, dayLabel, displayWeight, formatDuration, sessionNameForDay,
  weightShort, type Program, type ProgramSet, uiMessage, useTranslation, type UiMessage
} from '@liftjack/shared'
import { Alert, AppText, Button, Card, ConfirmSheet, EmptyState, ErrorState, IconButton, DetailPage, Screen, SegmentedControl, StatTile, deleteConfirmProps } from '../../../src/components/ui'
import { HeroButton } from '../../../src/components/ui/HeroButton'
import { useMotion } from '../../../src/lib/useMotion'
import { linkProps } from '../../../src/components/ui/link'
import { ExerciseEntry } from '../../../src/components/workouts/ExerciseEntry'
import { client, useSettingsStore, useWorkoutSession } from '../../../src/lib/liftjack'
import { SupersetList, ReadOnlyRest, supersetPlace } from '../../../src/components/workouts/SupersetReadOnly'
import { targetWeightLabel } from '@liftjack/shared'
import { useSessionPillInset } from '../../../src/components/workouts/SessionPill'

// Exercise-detail leaf, routed INSIDE the Programs stack (programs/exercise/[exerciseId])
// so back returns to this program — pushing the workouts-tab copy would jump tabs and
// strand the back stack. Both routes render the shared ExerciseDetailScreen.
const exercisePath = (exerciseId: number) => `/programs/exercise/${exerciseId}`
const startHref = '/workouts/start' as unknown as Href
const activeHref = '/workouts/active' as unknown as Href

// Rows shown before the review banner collapses behind a "Show all" toggle (#40).
const SUGGESTION_CAP = 3

function SetChip({ set, isBest, hasSuggestion, unit }: { set: ProgramSet; isBest: boolean; hasSuggestion: boolean; unit: string }) {
  const bright = isBest || hasSuggestion
  return (
    <AppText variant={bright ? 'bodySemibold' : 'body'} color={bright ? 'primary' : 'secondary'} style={{ fontVariant: ['tabular-nums'] }}>
      {set.target_duration && !set.target_reps
        ? formatDuration(set.target_duration)
        : `${targetWeightLabel(set.target_weight, unit)} × ${set.target_reps > 0 ? set.target_reps : '—'}`}
    </AppText>
  )
}

// One pending auto-progression suggestion (#40), flattened for the review banner.
interface Suggestion {
  setId: number
  exName: string
  setNumber: number
  oldLabel: string
  newLabel: string
}


export default function ProgramDetail() {
  const pillInset = useSessionPillInset()
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id: string }>()
  const settings = useSettingsStore((s) => s.settings)
  const fetchSettings = useSettingsStore((s) => s.fetch)
  const wUnit = weightShort(settings.weight_unit)
  const restOn = settings.rest_enabled ?? true
  // Only the action, not the session: subscribing to the whole store re-rendered this (often
  // hidden, still-mounted) screen on every set tick of a live workout. Whether one is running is
  // read when Start is pressed.
  const startSession = useWorkoutSession((s) => s.startSession)

  const [program, setProgram] = useState<Program | null>(null)
  const [loading, setLoading] = useState(true)
  // UiMessages, not their sentences, so the banners follow a live language switch.
  const [error, setError] = useState<UiMessage | null>(null)
  // Bumping this re-runs the load effect — three lines, rather than restructuring a
  // working effect to gain a retry button.
  const [retryKey, setRetryKey] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [resolving, setResolving] = useState(false)
  // Separate from `error`, which replaces the whole screen: a failed resolve must leave the
  // program on screen so the same buttons are still under the thumb to retry.
  const [resolveError, setResolveError] = useState<UiMessage | null>(null)
  const [showAllSuggestions, setShowAllSuggestions] = useState(false)
  const { reduced } = useMotion()
  const daysRef = useRef<ScrollViewInstance>(null)
  // The day before it stays in sight, so the row says there is more on both sides.
  const showDay = useCallback((x: number) => daysRef.current?.scrollTo({ x: Math.max(0, x - 96), animated: !reduced }), [reduced])
  const [selectedDayIdx, setSelectedDayIdx] = useState(0)

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  // Bumped by both the focus refetch and resolveSuggestions. "Last dispatched wins"
  // isn't enough on its own — the GET and the PATCH are independent HTTP requests, so
  // a focus refetch dispatched AFTER an Accept/Dismiss tap can still have its response
  // computed from a server-side read that lands before the PATCH commits, and land
  // either before or after the PATCH's own response. So resolveSuggestions applies its
  // result unconditionally (only one can ever be in flight — the `resolving` guard
  // below blocks a second tap) and bumps the seq again AFTER doing so, invalidating
  // any refetch that was dispatched at any point up to that moment, however its
  // response happens to be ordered.
  const requestSeq = useRef(0)

  // Accept (apply → target) or dismiss staged auto-progression suggestions (#40),
  // then refresh from the returned program.
  const resolveSuggestions = async (accept: number[], dismiss: number[]) => {
    if (!program || resolving) return
    setResolving(true)
    setResolveError(null)
    ++requestSeq.current
    try {
      const updated = await client.programAPI.resolveSuggestions(program.id, { accept, dismiss })
      setProgram(updated)
    } catch (err) {
      setResolveError({ key: 'programs.detail.suggestions.saveFailed', cause: err })
    } finally {
      // Invalidate any focus refetch still in flight from before this point — its
      // response can't be trusted to reflect this write, whichever order it lands in.
      // Must run on failure too, not just success, or a refetch dispatched during a
      // failed PATCH can still pass the seq check and apply stale data.
      ++requestSeq.current
      setResolving(false)
    }
  }

  // Refetch on every focus (not just mount) — otherwise a routine reopened from the tab
  // bar shows whatever it looked like when the screen was first pushed, missing targets
  // approved elsewhere or auto-progression suggestions staged by a workout finished since
  // (#40). `loading` only gates the very first render — later refetches update silently
  // so revisiting the screen doesn't flash the full-screen spinner over existing content.
  // A refetch failure only surfaces the full-screen error when nothing has loaded yet —
  // once a program is showing, a transient refocus failure leaves it in place instead of
  // wiping the screen (matches the dashboard's focus-refetch, which doesn't setError at all).
  const loadedRef = useRef(false)
  useFocusEffect(
    useCallback(() => {
      let cancelled = false
      const load = async () => {
        const seq = ++requestSeq.current
        try {
          const data = await client.programAPI.get(Number(id))
          if (!cancelled && requestSeq.current === seq) {
            setProgram(data)
            setError(null)
            // Only seed the day selection from the server's "due today" on the FIRST
            // load — later focus refetches must not yank the user off a day they
            // deliberately picked to look at.
            if (!loadedRef.current) setSelectedDayIdx(data.current_day_index || 0)
            loadedRef.current = true
          }
        } catch (err) {
          if (!cancelled && !loadedRef.current) setError({ key: 'errors.unknown', cause: err })
        } finally {
          if (!cancelled) setLoading(false)
        }
      }
      load()
      return () => { cancelled = true }
    // retryKey is not read in the body — it IS the trigger. Changing it gives the
    // callback a new identity, which is what makes useFocusEffect run the load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, retryKey])
  )

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/programs'))

  const days = program?.days ?? []
  const selectedDay = days[selectedDayIdx]

  const handleStart = () => {
    if (!program || !selectedDay || selectedDay.is_rest_day) return
    // navigate (not push): programs → workouts is a cross-tab jump; push corrupts the
    // native tab/back stack (the "can't get off the workout from a program" bug).
    if (useWorkoutSession.getState().session) { router.navigate(startHref); return }
    startSession(sessionNameForDay(program, selectedDay), activeSessionExercisesForDay(selectedDay), program.id, selectedDay.id)
    router.navigate(activeHref)
  }

  // The catch here just closed up and left the screen unchanged, which is
  // indistinguishable from a tap that never registered. It says why now.
  const remove = useAsyncAction(async () => {
    if (!program) return
    await client.programAPI.delete(program.id)
    goBack() // list refetches on focus
  }, t('programs.deleteFailed'))

  if (loading) return <DetailPage loading back={{ onPress: goBack, label: t('programs.detail.backToPrograms') }} />

  if (error || !program) {
    return (
      <Screen maxWidth="medium">
        <View className="flex-1 py-4">
          <ErrorState
            size="page"
            title={t('programs.detail.loadFailed')}
            message={error ? uiMessage(error) : t('programs.detail.gone')}
            onRetry={error ? () => { setError(null); setRetryKey((k) => k + 1) } : undefined}
            secondary={<Button title={t('programs.detail.backToPrograms')} variant="secondary" onPress={goBack} />}
          />
        </View>
      </Screen>
    )
  }

  const allExs = allExercises(program)
  const totalSets = allExs.reduce((s, ex) => s + (ex.sets ?? []).length, 0)

  // Pending auto-progression suggestions (#40). A suggestion exists when suggested_reps
  // is set. Show the FULL reps×weight on both sides when both changed (a heavier set can
  // also drop the rep target — the user must see that before approving), else the single
  // changed dimension.
  const suggestions: Suggestion[] = allExs.flatMap((ex) =>
    (ex.sets ?? [])
      .filter((s) => s.id != null && s.suggested_reps != null)
      .map((s) => {
        const sw = s.suggested_weight as number
        const sr = s.suggested_reps as number
        const weightChanged = s.suggested_weight != null && Math.abs(sw - s.target_weight) > 1e-6
        const repsChanged = sr !== s.target_reps
        let oldLabel: string, newLabel: string
        if (weightChanged && repsChanged) {
          oldLabel = `${targetWeightLabel(s.target_weight, wUnit)} × ${s.target_reps}`
          newLabel = `${targetWeightLabel(sw, wUnit)} × ${sr}`
        } else if (weightChanged) {
          oldLabel = targetWeightLabel(s.target_weight, wUnit)
          newLabel = targetWeightLabel(sw, wUnit)
        } else {
          oldLabel = `${s.target_reps}`
          newLabel = t('common.count.reps', { count: sr })
        }
        return {
          setId: s.id as number,
          exName: ex.exercise?.name ?? t('programs.detail.suggestions.exerciseFallback'),
          setNumber: s.set_number,
          oldLabel,
          newLabel,
        }
      })
  )
  const suggestedSetIds = suggestions.map((s) => s.setId)

  return (
    <DetailPage
      inset={pillInset}
      title={program.name}
      back={{ onPress: goBack, label: t('programs.detail.backToPrograms') }}
      action={
        <View className="flex-row items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={Pencil}
            title={t('common.edit')}
            accessibilityLabel={t('programs.detail.editLabel')}
            link={linkProps(`/programs/${program.id}/edit`, () => router.push(`/programs/${program.id}/edit`))}
          />
          <IconButton
            icon={Trash2}
            label={t('programs.detail.deleteLabel')}
            variant="danger"
            onPress={() => setConfirming(true)}
            disabled={remove.busy}
          />
        </View>
      }
    >
      <ConfirmSheet
        {...deleteConfirmProps({ title: t('programs.deleteConfirmTitle'), name: program.name })}
        open={confirming}
        busy={remove.busy}
        error={remove.error}
        onConfirm={() => { void remove.run() }}
        onCancel={() => { setConfirming(false); remove.reset() }}
      />

      {/* Auto-progression (#40): the targets beaten last workout, to take or leave. */}
      {suggestions.length > 0 && (
        <Card>
          <AppText variant="heading" className="mb-2">{t('programs.detail.suggestions.title')}</AppText>
          {(showAllSuggestions ? suggestions : suggestions.slice(0, SUGGESTION_CAP)).map((sg) => (
            <View key={sg.setId} className="min-h-16 flex-row items-center gap-3 border-t border-surface-border py-2">
              <View className="min-w-0 flex-1">
                <AppText variant="bodySemibold" numberOfLines={1}>{sg.exName}</AppText>
                <AppText variant="caption" color="muted">{t('programs.detail.suggestions.set', { number: sg.setNumber })}</AppText>
              </View>
              <View className="items-end">
                <AppText variant="bodySemibold" style={{ fontVariant: ['tabular-nums'] }}>{sg.newLabel}</AppText>
                <AppText variant="caption" color="muted" style={{ fontVariant: ['tabular-nums'], textDecorationLine: 'line-through' }}>{sg.oldLabel}</AppText>
              </View>
              <View className="flex-row gap-3">
                <IconButton icon={Check} label={t('programs.detail.suggestions.accept', { name: sg.exName, number: sg.setNumber })} variant="secondary" disabled={resolving} onPress={() => resolveSuggestions([sg.setId], [])} />
                <IconButton icon={X} label={t('programs.detail.suggestions.dismiss', { name: sg.exName, number: sg.setNumber })} disabled={resolving} onPress={() => resolveSuggestions([], [sg.setId])} />
              </View>
            </View>
          ))}
          {suggestions.length > SUGGESTION_CAP && (
            <Button
              variant="ghost"
              title={showAllSuggestions ? t('programs.detail.suggestions.showLess') : t('programs.detail.suggestions.showAll', { total: suggestions.length })}
              onPress={() => setShowAllSuggestions((v) => !v)}
            />
          )}
          {resolveError && <Alert variant="error" size="compact" className="mt-2">{uiMessage(resolveError)}</Alert>}
          <View className="mt-3 flex-row gap-3">
            <Button className="flex-1" variant="secondary" title={t('programs.detail.suggestions.dismissAll')} disabled={resolving} onPress={() => resolveSuggestions([], suggestedSetIds)} />
            <Button className="flex-1" title={t('programs.detail.suggestions.applyAll', { total: suggestions.length })} disabled={resolving} onPress={() => resolveSuggestions(suggestedSetIds, [])} />
          </View>
        </Card>
      )}

      {program.notes ? <AppText color="secondary">{program.notes}</AppText> : null}
      <View className="flex-row gap-4">
        <StatTile value={days.length ? String(days.length) : '—'} label={t('programs.detail.stats.cycle')} />
        <StatTile value={String(allExs.length)} label={t('programs.detail.stats.exercises')} />
        <StatTile value={String(totalSets)} label={t('programs.detail.stats.totalSets')} />
      </View>

      {/* Day strip — the program's repeating cycle, in order. Selecting a day
          shows its exercises below; it does NOT change which day is "due"
          (that's server-computed from logged workouts). */}
      {days.length === 0 ? (
        <EmptyState
          compact
          title={t('programs.detail.noDays')}
          action={<Button size="sm" variant="secondary" title={t('programs.detail.addDay')} onPress={() => router.push(`/programs/${program.id}/edit`)} />}
        />
      ) : (
        // A long program's days run past the edge of a phone.
        <ScrollView ref={daysRef} horizontal showsHorizontalScrollIndicator={false}>
          <SegmentedControl
            onPlaced={showDay}
            options={days.map((day, i) => ({
              value: String(i),
              label: i === program.current_day_index
                ? t('programs.card.today', { day: dayLabel(day, day.order_index) })
                : dayLabel(day, day.order_index),
            }))}
            value={String(selectedDayIdx)}
            onChange={(i) => setSelectedDayIdx(Number(i))}
          />
        </ScrollView>
      )}

      {/* Selected day's exercises */}
      {selectedDay?.is_rest_day ? (
        <EmptyState compact title={t('programs.day.rest')} subtitle={t('programs.detail.restDayHint')} />
      ) : selectedDay ? (
        <>
          {!restOn && (
                <AppText variant="caption" color="muted">{t('common.rest.timerOff')}</AppText>
          )}
          <HeroButton title={t('programs.detail.startLabel')} onPress={handleStart} />
          <View>
            {(selectedDay.exercises ?? []).length === 0 ? (
              <EmptyState compact title={t('programs.detail.noExercises')} />
            ) : <SupersetList rows={selectedDay.exercises} restOn={restOn} renderMember={(ex, slot) => {
          const sets = ex.sets ?? []
          const maxTargetLbs = sets.length > 0 ? Math.max(...sets.map((s) => s.target_weight || 0)) : 0
          const maxTarget = displayWeight(maxTargetLbs, wUnit)
          const setsSummary = [
            t('common.count.sets', { count: sets.length }),
            ...(maxTarget > 0 ? [t('programs.detail.target', { weight: maxTarget, unit: wUnit })] : []),
          ].join(', ')

          return (
            <ExerciseEntry
              key={ex.id ?? ex.exercise_id}
              exercise={ex.exercise}
              exerciseId={ex.exercise_id}
              href={exercisePath(ex.exercise_id)}
              slot={slot}
              place={supersetPlace(selectedDay.exercises, slot.index)}
              summary={setsSummary}
              sets={sets.length > 0 ? sets.map((set, i) => (
                <SetChip key={i} set={set} isBest={set.target_weight === maxTargetLbs && maxTargetLbs > 0} hasSuggestion={set.suggested_reps != null} unit={wUnit} />
              )) : null}
              rest={restOn && !slot.grouped && sets.length > 0 ? <ReadOnlyRest place={null} restSeconds={ex.rest_seconds} /> : null}
            />
          )
            }} />}
          </View>
        </>
      ) : null}
    </DetailPage>
  )
}
