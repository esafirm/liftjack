import type { ReactNode } from 'react'
import { router } from 'expo-router'
import { useTranslation } from '@liftjack/shared'
import { Plus } from '../ui/icons'
import { IconButton, ListScreenSkeleton } from '../ui'
import { PendingWorkouts } from './PendingWorkoutRow'

// The Workouts page while it loads, its title and Log button already real.
export function WorkoutsSkeleton({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <ListScreenSkeleton
      title={t('workouts.list.title')}
      statCount={3}
      above={<PendingWorkouts />}
      overlay={children}
      action={
        <IconButton
          icon={Plus}
          label={t('workouts.list.logWorkout')}
          variant="solid"
          size="md"
          onPress={() => router.push('/workouts/new')}
        />
      }
    />
  )
}
