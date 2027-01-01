import { useState } from 'react'
import { View } from 'react-native'
import { Plus } from '../ui/icons'
import {
  moveItem, normaliseSupersets, occurrenceKeys, useTranslation, type Exercise,
} from '@liftjack/shared'
import { Button, EmptyState } from '../ui'
import { ExerciseFormList } from '../workouts/ExerciseFormCard'
import { ExercisePicker } from '../workouts/ExercisePicker'
import { ReorderButton, ReorderExercisesSheet } from '../workouts/ReorderExercisesSheet'
import { useStableCallback } from '../../hooks/useStableCallback'
import type { DayExerciseDraft } from './types'

interface Props {
  exercises: DayExerciseDraft[]
  onChange: (exercises: DayExerciseDraft[]) => void
  pickerExercises: Record<number, Exercise>
  onCacheExercise: (ex: Exercise) => void
  unit: string
  restSecondsDefault: number
  inputAccessoryViewID?: string
}

// The exercises of one program day: name, notes, rest and target sets.
export function DayExercisesEditor({
  exercises, onChange, pickerExercises, onCacheExercise, unit, restSecondsDefault, inputAccessoryViewID,
}: Props) {
  const { t } = useTranslation()
  const [showPicker, setShowPicker] = useState(false)
  const [showReorder, setShowReorder] = useState(false)

  const addExercise = (exercise: Exercise) => {
    onCacheExercise(exercise)
    onChange([...exercises, {
      exercise_id: exercise.id,
      notes: '',
      rest_seconds: restSecondsDefault,
      sets: [{ set_number: 1, reps: 0, weight: 0 }],
      superset_group: null,
    }])
    setShowPicker(false)
  }

  // useStableCallback (not plain useCallback): these read `exercises`/`onChange`
  // straight from props, but must keep a permanently stable identity — otherwise
  // every edit (any set/notes/rest change anywhere) hands ExerciseFormCard a new
  // handler prop, which invalidates its memo for every card, not just the edited
  // one (the visible lag when a program has many exercises).
  const removeExercise = useStableCallback((index: number) =>
    onChange(normaliseSupersets(exercises.filter((_, i) => i !== index))))

  const addSet = useStableCallback((exIdx: number) => {
    onChange(exercises.map((ex, i) => {
      if (i !== exIdx) return ex
      const last = ex.sets[ex.sets.length - 1]
      return { ...ex, sets: [...ex.sets, { set_number: ex.sets.length + 1, reps: last?.reps ?? 0, weight: last?.weight ?? 0 }] }
    }))
  })

  const removeSet = useStableCallback((exIdx: number, setIdx: number) => {
    onChange(exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, sets: ex.sets.filter((_, j) => j !== setIdx) })))
  })

  const updateSet = useStableCallback((exIdx: number, setIdx: number, field: 'reps' | 'weight', value: string) => {
    onChange(exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, sets: ex.sets.map((s, j) => (j !== setIdx ? s : { ...s, [field]: Number(value) || 0 })) })))
  })

  const updateExNotes = useStableCallback((exIdx: number, text: string) => {
    onChange(exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, notes: text })))
  })

  const setExRest = useStableCallback((exIdx: number, secs: number) => {
    onChange(exercises.map((ex, i) => (i !== exIdx ? ex : { ...ex, rest_seconds: secs })))
  })

  const openReorder = useStableCallback(() => setShowReorder(true))
  const moveExercise = useStableCallback((from: number, to: number) =>
    onChange(normaliseSupersets(moveItem(exercises, from, to))))

  const rewrite = useStableCallback((fn: (rows: DayExerciseDraft[]) => DayExerciseDraft[]) => onChange(fn(exercises)))

  const selectedIds = exercises.map((e) => e.exercise_id)
  const rowKeys = occurrenceKeys(selectedIds)

  return (
    <View>
      <View className="mb-3 flex-row items-center gap-2">
        <Button size="sm" icon={Plus} title={t('common.addExercise')} onPress={() => setShowPicker(true)} className="flex-1" />
        {exercises.length > 1 ? <ReorderButton onPress={openReorder} /> : null}
      </View>

      {exercises.length === 0 ? (
        <EmptyState compact title={t('programs.form.dayEditor.emptyTitle')} subtitle={t('programs.form.dayEditor.emptySubtitle')} />
      ) : (
        <View className="gap-4">
          <ExerciseFormList
            exercises={exercises}
            rowKeys={rowKeys}
            pickerExercises={pickerExercises}
            unit={unit}
            onRewrite={rewrite}
            onRemove={removeExercise}
            onNotesChange={updateExNotes}
            onAddSet={addSet}
            onRemoveSet={removeSet}
            onUpdateSet={updateSet}
            onRestChange={setExRest}
            inputAccessoryViewID={inputAccessoryViewID}
          />
          <Button
            variant="secondary"
            icon={Plus}
            title={t('common.addExercise')}
            accessibilityLabel={t('workouts.form.addExerciseLabel')}
            onPress={() => setShowPicker(true)}
          />
        </View>
      )}

      {showPicker && (
        <ExercisePicker selectedIds={selectedIds} onSelect={addExercise} onClose={() => setShowPicker(false)} />
      )}
      <ReorderExercisesSheet
        open={showReorder}
        names={exercises.map((e) => pickerExercises[e.exercise_id]?.name ?? t('workouts.form.exerciseFallback'))}
        rowKeys={rowKeys}
        groups={exercises.map((e) => e.superset_group)}
        onMove={moveExercise}
        onClose={() => setShowReorder(false)}
      />
    </View>
  )
}
