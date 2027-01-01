import { useState } from 'react'
import { router, type Href } from 'expo-router'
import { BookOpen, Play } from '../ui/icons'
import type { Program, ProgramDay } from '@liftjack/shared'
import {
  activeSessionExercisesForDay, allExercises, dayLabel, isDayStartable, programExerciseCount, programSetCount,
  sessionNameForDay, todaysDay, useAsyncAction, useTranslation,
} from '@liftjack/shared'
import { IconButton, ListEntry } from '../ui'
import { client, useWorkoutSession } from '../../lib/liftjack'
import { ExerciseImage } from '../workouts/ExerciseImage'
import { DayPickerSheet, pickProgramDay } from './DayPickerSheet'

interface Props {
  program: Program
  onPress: () => void
  /** Called after a successful server delete : the screen reloads the list. */
  onDeleted: (id: number) => void
}

// Active-session routes live in the workouts stack (start / active); cast to Href the
// same way the other cross-stack links do.
const startHref = '/workouts/start' as unknown as Href
const activeHref = '/workouts/active' as unknown as Href

export function ProgramCard({ program, onPress, onDeleted }: Props) {
  const { t } = useTranslation()
  // Only the action, not the session: subscribing to the whole store re-rendered this (often
  // hidden, still-mounted) screen on every set tick of a live workout. Whether one is running is
  // read when Start is pressed.
  const startSession = useWorkoutSession((s) => s.startSession)
  const [dayPickFor, setDayPickFor] = useState<Program | null>(null)

  const today = todaysDay(program)
  const first = allExercises(program)[0]

  const beginSession = (day: ProgramDay) => {
    startSession(sessionNameForDay(program, day), activeSessionExercisesForDay(day), program.id, day.id)
    setDayPickFor(null)
    router.navigate(activeHref)
  }

  // 1:1 with web: an existing session takes priority (resume/discard on the start
  // screen); otherwise seed a session from today's due day (or ask which day, for a
  // multi-workout-day program) and open it.
  const handleStart = () => {
    // navigate (not push): programs → workouts is a cross-tab jump; push corrupts the
    // native tab/back stack (the "can't get off the workout from a program" bug).
    if (useWorkoutSession.getState().session) { router.navigate(startHref); return }
    if (isDayStartable(today)) {
      beginSession(today)
      return
    }
    // Today's slot is a rest day (or unknown) — let them pick a day explicitly
    // instead of silently starting nothing. A program with zero workout days has
    // nothing to pick either, so fall back to the program detail page (web parity).
    pickProgramDay(program, (_p, day) => beginSession(day), setDayPickFor, () => router.push(`/programs/${program.id}`))
  }

  const remove = useAsyncAction(async () => {
    await client.programAPI.delete(program.id)
    onDeleted(program.id)
  }, t('programs.deleteFailed'))

  return (
    <>
      <ListEntry
        href={`/programs/${program.id}`}
        onPress={onPress}
        label={program.name}
        title={program.name}
        lead={<ExerciseImage url={first?.exercise?.image_url} muscles={first?.exercise} photo={first ? { exerciseId: first.exercise_id, photoId: first.exercise?.photo_id } : undefined} fallbackIcon={BookOpen} />}
        lines={[
          [t('common.count.exercises', { count: programExerciseCount(program) }), t('common.count.sets', { count: programSetCount(program) })].join(', '),
          (program.days?.length ?? 0) > 1 && today && (today.is_rest_day ? t('programs.card.restToday') : t('programs.card.today', { day: dayLabel(today, today.order_index) })),
        ]}
        // Starting is what a program is for, so it is on the row and not in the menu.
        action={
          <IconButton icon={Play} label={t('programs.card.startNamed', { name: program.name })} variant="solid" size="md" onPress={handleStart} disabled={remove.busy} />
        }
        optionsLabel={t('programs.card.optionsNamed', { name: program.name })}
        editLabel={t('programs.card.editNamed', { name: program.name })}
        deleteLabel={t('programs.card.deleteNamed', { name: program.name })}
        onEdit={() => router.push(`/programs/${program.id}/edit`)}
        remove={remove}
        confirm={{ title: t('programs.deleteConfirmTitle'), name: program.name }}
      />
      <DayPickerSheet program={dayPickFor} onSelect={(_p, day) => beginSession(day)} onClose={() => setDayPickFor(null)} />
    </>
  )
}
