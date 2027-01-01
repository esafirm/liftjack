import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, ScrollView, View, type ScrollViewInstance } from 'react-native'
import { router } from 'expo-router'
import {
  BookOpen, Plus,
} from '../../../src/components/ui/icons'
import { useAsyncAction, formatNumber, moveItem, normaliseSupersets, occurrenceKeys, weightShort, apiSetToForm, formSetToReq, formSummary, newFormSet, removeFormSet, setFormSetRpe, setFormSetWarmup, type FormSet, type Exercise, type Program, type ProgramDay, dayToInstant, todayStr, uiMessage, useTranslation, type UiMessage } from '@liftjack/shared'
import { Alert, Button, DateInput, EmptyState, Field, PageHeader, Screen, scrollBleed } from '../../../src/components/ui'
import { FieldHeader, FieldTitle } from '../../../src/components/ui/FieldHeader'

import { ExerciseFormList } from '../../../src/components/workouts/ExerciseFormCard'
import { useNarrow } from '../../../src/components/workouts/SetFields'
import { DurationField } from '../../../src/components/workouts/DurationField'
import { ExercisePicker } from '../../../src/components/workouts/ExercisePicker'
import { ReorderButton, ReorderExercisesSheet } from '../../../src/components/workouts/ReorderExercisesSheet'
import { KeyboardDoneAccessory } from '../../../src/components/ui/KeyboardDoneAccessory'
import { ProgramPicker } from '../../../src/components/workouts/ProgramPicker'
import { client, useSettingsStore } from '../../../src/lib/liftjack'
import { useBreakpoint } from '../../../src/lib/useBreakpoint'
import { useMotion } from '../../../src/lib/useMotion'

// Same shape as web's WorkoutFormData: weights/duration in DISPLAY units here;
// converted to lbs/seconds only in the submit payload.
interface WorkoutFormData {
  name: string
  notes: string
  duration: number
  date: string
  exercises: {
    exercise_id: number
    notes: string
    rest_seconds: number
    superset_group?: number | null
    sets: FormSet[]
  }[]
}

// One accessory bar per screen — unique ID so a stacked edit screen's bar can't clash.
const KEYPAD_DONE_ID = 'workout-new-keypad-done'


export default function AddWorkout() {
  const { t } = useTranslation()
  const settings = useSettingsStore((s) => s.settings)
  const fetchSettings = useSettingsStore((s) => s.fetch)
  const wUnit = weightShort(settings.weight_unit)
  const { lg } = useBreakpoint()
  // Below 360 the half-width duration stepper has no room for three digits and "min": stack Date and Duration.
  const narrow = useNarrow()
  // Web from lg: the scalar facts share one row and the actions size to their labels.
  const wide = Platform.OS === 'web' && lg
  // The browser does not drop smooth scrolling for reduced motion on its own; native keeps
  // the animated scroll it always had.
  const { reduced } = useMotion()
  const smooth = !(Platform.OS === 'web' && reduced)

  const [showPicker, setShowPicker] = useState(false)
  const [showReorder, setShowReorder] = useState(false)
  const [showProgramPicker, setShowProgramPicker] = useState(false)
  // Only what the FORM can say before anything is sent. What the SERVER says lives
  // on `save` below; both render in the same alert. A UiMessage rather than a sentence, so
  // the alert follows a language switch.
  const [error, setError] = useState<UiMessage | null>(null)
  const [pickerExercises, setPickerExercises] = useState<Record<number, Exercise>>({})
  const [formData, setFormData] = useState<WorkoutFormData>({
    name: '',
    notes: '',
    duration: 0,
    date: todayStr(),
    exercises: [],
  })
  const scrollRef = useRef<ScrollViewInstance>(null)

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])


  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/workouts'))

  const loadFromProgram = (_program: Program, day: ProgramDay) => {
    const newMap: Record<number, Exercise> = { ...pickerExercises }
    const newExercises = (day.exercises || []).map((ex) => {
      newMap[ex.exercise_id] = ex.exercise
      return {
        exercise_id: ex.exercise_id,
        notes: ex.notes || '',
        rest_seconds: ex.rest_seconds ?? (settings.rest_seconds_default ?? 90),
        superset_group: ex.superset_group ?? null,
        sets: (ex.sets || []).map((s) => apiSetToForm({ set_number: s.set_number, reps: s.target_reps, weight: s.target_weight }, settings.weight_unit)),
      }
    })
    setPickerExercises(newMap)
    setFormData((prev) => ({ ...prev, exercises: newExercises }))
    setShowProgramPicker(false)
    setError(null)
  }

  const addExercise = (exercise: Exercise) => {
    setPickerExercises((prev) => ({ ...prev, [exercise.id]: exercise }))
    setFormData((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        {
          exercise_id: exercise.id,
          notes: '',
          rest_seconds: settings.rest_seconds_default ?? 90,
          superset_group: null,
          sets: [newFormSet(1)],
        },
      ],
    }))
    setShowPicker(false)
    setError(null)
  }

  // These handlers are passed to the memoized ExerciseFormCard, so they must be both
  // referentially STABLE (useCallback with no deps — they only touch the setState updater)
  // and IMMUTABLE (replace only the changed exercise/set with a new object). Immutability
  // is what lets memo work: the edited card gets a fresh `sets`/`notes` ref and re-renders,
  // while every other card keeps its old refs and is skipped.
  const removeExercise = useCallback((index: number) =>
    setFormData((prev) => ({ ...prev, exercises: normaliseSupersets(prev.exercises.filter((_, i) => i !== index)) })), [])

  const addSet = useCallback((exIdx: number) => {
    setFormData((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) =>
        i !== exIdx ? ex : { ...ex, sets: [...ex.sets, newFormSet(ex.sets.length + 1)] }),
    }))
  }, [])

  const removeSet = useCallback((exIdx: number, setIdx: number) => {
    setFormData((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) =>
        i !== exIdx ? ex : { ...ex, sets: removeFormSet(ex.sets, setIdx) }),
    }))
  }, [])

  const setSetWarmup = useCallback((exIdx: number, setIdx: number, on: boolean) => {
    setFormData((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, sets: setFormSetWarmup(ex.sets, setIdx, on) })),
    }))
  }, [])

  const setSetRpe = useCallback((exIdx: number, setIdx: number, rpe: number | undefined) => {
    setFormData((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, sets: setFormSetRpe(ex.sets, setIdx, rpe) })),
    }))
  }, [])

  const updateSet = useCallback((exIdx: number, setIdx: number, field: 'reps' | 'weight' | 'duration' | 'distance', value: string) => {
    setFormData((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) =>
        i !== exIdx ? ex : {
          ...ex,
          sets: ex.sets.map((s, j) => (j !== setIdx ? s : { ...s, [field]: Number(value) || 0 })),
        }),
    }))
  }, [])

  const updateExNotes = useCallback((exIdx: number, text: string) => {
    setFormData((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, notes: text })),
    }))
  }, [])

  const openReorder = useCallback(() => setShowReorder(true), [])

  const rewriteExercises = useCallback((fn: (rows: WorkoutFormData['exercises']) => WorkoutFormData['exercises']) =>
    setFormData((prev) => ({ ...prev, exercises: fn(prev.exercises) })), [])
  const moveExercise = useCallback((from: number, to: number) =>
    setFormData((prev) => ({ ...prev, exercises: normaliseSupersets(moveItem(prev.exercises, from, to)) })), [])

  const setExRest = useCallback((exIdx: number, secs: number) => {
    setFormData((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, rest_seconds: secs })),
    }))
  }, [])

  const save = useAsyncAction(async () => {
    // The spread leaks `date`, which the server ignores.
    const payload = {
    ...formData,
    duration: formData.duration * 60,
    started_at: dayToInstant(formData.date),
    exercises: formData.exercises.map((ex) => ({
    ...ex,
    sets: ex.sets.map((s) => formSetToReq(s, settings.weight_unit)),
    })),
    }
    await client.workoutAPI.create(payload)
    // Web navigates to /workouts; pop back to the list (it reloads on focus).
    router.dismissTo('/workouts')
  }, t('workouts.form.createFailed'))

  // Web scrolls the window to top on error; here the ScrollView.
  useEffect(() => {
    if (error) scrollRef.current?.scrollTo({ y: 0, animated: smooth })
  }, [error, smooth])

  useEffect(() => {
    if (save.failureKey) scrollRef.current?.scrollTo({ y: 0, animated: smooth })
  }, [save.failureKey, smooth])

  const handleSubmit = async () => {
    if (!formData.name.trim()) { setError({ key: 'workouts.form.errors.nameRequired' }); return }
    if (formData.exercises.length === 0) { setError({ key: 'workouts.form.errors.noExercises' }); return }
    setError(null)
    void save.run()
  }

  const selectedIds = formData.exercises.map((e) => e.exercise_id)
  const rowKeys = occurrenceKeys(selectedIds)
  const canReorder = formData.exercises.length > 1
  const { exerciseCount, setCount, volume } = formSummary(formData.exercises, settings.weight_unit)
  const counts = {
    exercises: t('common.count.exercises', { count: exerciseCount }),
    sets: t('common.count.sets', { count: setCount }),
  }
  const summary = volume > 0
    ? t('workouts.form.summaryWithWeight', { ...counts, weight: formatNumber(volume, { grouped: true }), unit: wUnit })
    : t('workouts.form.summary', counts)

  return (
    <Screen maxWidth="medium">
      <ScrollView
        ref={scrollRef}
        style={scrollBleed} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        // Drag-to-dismiss the keyboard: 'interactive' (finger-tracked) is iOS-only;
        // Android falls back to dismiss-on-drag-start.
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <View className="gap-6 py-4">
          {/* Back + title */}
          <PageHeader back={{ onPress: goBack, label: t('common.goBack') }} title={t('workouts.form.logTitle')} subtitle={summary} />

          {/* Form/request error — boxed alert (authui AuthError pattern) */}
          {error || save.error ? (
            <Alert variant="error">{error ? uiMessage(error) : save.error}</Alert>
          ) : null}

          <View className={wide ? 'flex-row gap-4' : 'gap-6'}>
            <View className={wide ? 'flex-1' : ''}>
              <FieldHeader label={t('workouts.form.name')} requiredInput />
              <Field
                // The header above is not tied to the input in the DOM, so web names it here.
                accessibilityLabel={Platform.OS === 'web' ? t('workouts.form.name') : undefined}
                required
                value={formData.name}
                onChangeText={(text) => setFormData((prev) => ({ ...prev, name: text }))}
                placeholder={t('workouts.form.namePlaceholder')}
              />
            </View>

            {/* Date + duration share a row — related scalar facts, half-width each. The
                duration stepper is a single overflow-hidden container, so it fits the
                half column; DateInput opens its picker in a full-width Modal so the
                half-width trigger doesn't crush the calendar. */}
            <View className={narrow ? 'gap-3' : 'flex-row gap-3'}>
              <View className={wide ? 'w-44' : narrow ? '' : 'flex-[2]'}>
                <FieldHeader label={t('workouts.form.date')} />
                <DateInput
                  value={formData.date}
                  onChange={(d) => setFormData((prev) => ({ ...prev, date: d }))}
                  maximumDate={new Date()}
                />
              </View>
              <View className={wide ? 'w-36' : narrow ? '' : 'flex-1'}>
                {/* "min" already rides the value, so the label stays just "Duration". */}
                <FieldHeader label={t('workouts.form.duration')} />
                <DurationField
                  value={formData.duration}
                  onChange={(m) => setFormData((prev) => ({ ...prev, duration: m }))}
                  inputAccessoryViewID={KEYPAD_DONE_ID}
                />
              </View>
            </View>
          </View>

          <View>
            <FieldHeader label={t('common.notes')} />
            <Field
              accessibilityLabel={Platform.OS === 'web' ? t('common.notes') : undefined}
              value={formData.notes}
              onChangeText={(text) => setFormData((prev) => ({ ...prev, notes: text }))}
              placeholder={t('workouts.form.notesPlaceholder')}
              multiline
            />
          </View>

          {/* Exercises section (no summary strip — the header caption already
              carries exercises · sets · total weight) */}
          <View>
            {/* Label row + full-width button row: label group AND two buttons don't
                fit one 390pt row (the Add button clipped off-screen), and equal-width
                buttons make friendlier touch targets anyway. */}
            <View className={wide ? 'mb-3 flex-row items-center justify-between' : 'mb-3'}>
              <View className={`${wide ? '' : 'mb-2.5 '}flex-row items-center gap-2`}>
                <FieldTitle label={t('workouts.form.exercises')} required />
                {/* Phone: the button row is full; the label row has the room. */}
                {!wide && canReorder ? <ReorderButton onPress={openReorder} className="ml-auto" /> : null}
              </View>
              <View className="flex-row items-center gap-2">
                {wide && canReorder ? <ReorderButton onPress={openReorder} /> : null}
                <Button size="sm" variant="secondary" icon={BookOpen} title={t('workouts.form.loadProgram')} onPress={() => setShowProgramPicker(true)} className={wide ? undefined : 'flex-1'} />
                <Button size="sm" icon={Plus} title={t('common.addExercise')} onPress={() => setShowPicker(true)} className={wide ? undefined : 'flex-1'} />
              </View>
            </View>

            {formData.exercises.length === 0 && (
              <EmptyState
                compact
                title={t('workouts.form.empty.createTitle')}
                subtitle={t('workouts.form.empty.createHint')}
              />
            )}

            <View className="gap-4">
              <ExerciseFormList
                exercises={formData.exercises}
                rowKeys={rowKeys}
                pickerExercises={pickerExercises}
                unit={wUnit}
                onRewrite={rewriteExercises}
                onRemove={removeExercise}
                onNotesChange={updateExNotes}
                onAddSet={addSet}
                onRemoveSet={removeSet}
                onSetWarmup={setSetWarmup}
                onSetRpe={setSetRpe}
                onUpdateSet={updateSet}
                onRestChange={setExRest}
                inputAccessoryViewID={KEYPAD_DONE_ID}
                typedSets
              />
              {/* Thumb-zone duplicate of Add Exercise: the header buttons scroll away
                  as cards stack up, so the "next exercise" tap lands where the thumb
                  already is (right after the last card) — no scroll-to-top round trip. */}
              {formData.exercises.length > 0 && (
                <Button
                  variant="secondary"
                  icon={Plus}
                  title={t('common.addExercise')}
                  accessibilityLabel={t('workouts.form.addExerciseLabel')}
                  onPress={() => setShowPicker(true)}
                />
              )}
            </View>
          </View>

        </View>
      </ScrollView>

      {/* Sticky footer actions — Save stays reachable however long the form grows.
          -mx-6 lets the divider span edge-to-edge past Screen's px-6. */}
      <View className={`-mx-6 flex-row gap-3 bg-surface-base px-6 pb-2 pt-3 ${wide ? 'justify-end' : ''}`}>
        <Button title={t('common.cancel')} variant="secondary" className={wide ? 'min-w-32' : 'flex-1'} onPress={goBack} />
        <Button title={t('workouts.form.saveWorkout')} className={wide ? 'min-w-40' : 'flex-1'} onPress={handleSubmit} loading={save.busy} />
      </View>

      {/* iOS-only Done bar docked above the numeric keypads (they have no return key). */}
      <KeyboardDoneAccessory nativeID={KEYPAD_DONE_ID} />

      {/* Conditionally mounted, exactly like web — search state resets per open. */}
      {showPicker && (
        <ExercisePicker selectedIds={selectedIds} onSelect={addExercise} onClose={() => setShowPicker(false)} />
      )}
      <ReorderExercisesSheet
        open={showReorder}
        names={formData.exercises.map((e) => pickerExercises[e.exercise_id]?.name ?? t('workouts.form.exerciseFallback'))}
        rowKeys={rowKeys}
        groups={formData.exercises.map((e) => e.superset_group)}
        onMove={moveExercise}
        onClose={() => setShowReorder(false)}
      />
      {showProgramPicker && (
        <ProgramPicker onSelect={loadFromProgram} onClose={() => setShowProgramPicker(false)} />
      )}
    </Screen>
  )
}
