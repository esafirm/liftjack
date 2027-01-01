import { compactVolume } from '../../utils/exerciseUtils'
import { router } from 'expo-router'
import { calcVolume, displayVolume, formatDay, formatDistance, useAsyncAction, useTranslation, workoutDay, workoutDistance, type Workout } from '@liftjack/shared'
import { ListEntry, type UploadStatus } from '../ui'
import { client } from '../../lib/liftjack'
import { ExerciseImage } from './ExerciseImage'

interface Props {
  workout: Workout
  /** Display unit short label ('lb' | 'kg'); volume converts from server lbs. */
  unit: string
  onPress: () => void
  /** Called after a successful server delete: the screen reloads the list. */
  onDeleted: (id: number) => void
  /** A workout that is only on this device. */
  status?: UploadStatus
}

export function WorkoutCard({ workout, unit, onPress, onDeleted, status }: Props) {
  const { t } = useTranslation()
  const minutes = Math.round(workout.duration / 60)
  const first = workout.exercises?.[0]
  const volume = displayVolume(calcVolume(workout), unit)
  const distance = workoutDistance(workout)
  const remove = useAsyncAction(async () => {
    await client.workoutAPI.delete(workout.id)
    onDeleted(workout.id)
  }, t('workouts.deleteFailed'))

  return (
    <ListEntry
      href={`/workouts/${workout.id}`}
      onPress={onPress}
      label={workout.name}
      title={workout.name}
      lead={<ExerciseImage url={first?.exercise?.image_url} muscles={first?.exercise} photo={first ? { exerciseId: first.exercise_id, photoId: first.exercise?.photo_id } : undefined} />}
      lines={[
        [formatDay(workoutDay(workout), 'monthDayYear'), minutes > 0 && t('workouts.card.minutes', { minutes })].filter(Boolean).join(', '),
        [
          t('common.count.exercises', { count: workout.exercises?.length || 0 }),
          volume > 0 && `${compactVolume(volume)} ${unit}`,
          distance > 0 && formatDistance(distance, unit),
        ].filter(Boolean).join(', '),
      ]}
      optionsLabel={t('workouts.card.optionsNamed', { name: workout.name })}
      editLabel={t('workouts.card.editNamed', { name: workout.name })}
      deleteLabel={t('workouts.card.deleteNamed', { name: workout.name })}
      onEdit={() => router.push(`/workouts/${workout.id}/edit`)}
      remove={remove}
      confirm={{ title: t('workouts.deleteConfirmTitle'), name: workout.name }}
      status={status}
    />
  )
}
