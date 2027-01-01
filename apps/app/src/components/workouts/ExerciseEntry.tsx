import type { ReactNode } from 'react'
import { Platform, Pressable, View } from 'react-native'
import { router, type Href } from 'expo-router'
import type { Exercise } from '@liftjack/shared'
import { AppText, interactive, linkProps } from '../ui'
import { PRESS } from '../ui/interaction'
import { rememberExercise } from '../../lib/knownExercises'
import { part } from '../../lib/pageTransition'
import { muscleChipLabel } from '../../utils/exerciseUtils'
import { ExerciseImage } from './ExerciseImage'
import { ExerciseThumb } from './superset'
import { useSupersetCardLabel, type MemberSlot, type SupersetPlace } from './SupersetReadOnly'

interface Props {
  exercise?: Exercise
  exerciseId: number
  /** The exercise's page, inside the tab it is opened from so back returns here. */
  href: string
  slot: MemberSlot
  place: SupersetPlace | null
  summary: string
  /** Its sets, as one wrapping line. */
  sets?: ReactNode
  rest?: ReactNode
}

// One exercise of a workout or a program, read only: its name, the muscle and the sets.
export function ExerciseEntry({ exercise, exerciseId, href, slot, place, summary, sets, rest }: Props) {
  const label = useSupersetCardLabel()
  const picture = { url: exercise?.image_url, muscles: exercise, photo: { exerciseId, photoId: exercise?.photo_id } }
  const muscle = exercise?.muscle_group ? muscleChipLabel(exercise.muscle_group) : ''
  return (
    <Pressable
      {...linkProps(href, () => { rememberExercise(exercise); router.push(href as Href) })}
      // On web it is a link, named by what it opens rather than its text run together.
      accessibilityLabel={Platform.OS === 'web' ? label(place, exercise?.name) : undefined}
      className={`flex-row gap-4 ${PRESS.card} ${interactive('hover:opacity-80')} ${slot.grouped ? 'p-4' : 'border-t border-surface-border py-5'}`}
    >
      {slot.grouped ? <ExerciseThumb {...picture} tag={slot.tag} colorIndex={slot.colorIndex} /> : <ExerciseImage {...picture} />}
      <View className="min-w-0 flex-1">
        <AppText {...part('row-title')} variant="subheading" numberOfLines={2} className="self-start">{exercise?.name}</AppText>
        <AppText variant="caption" color="muted" className="mt-0.5">{[muscle, summary].filter(Boolean).join(', ')}</AppText>
        {sets ? <View className="mt-2.5 flex-row flex-wrap gap-x-5 gap-y-1">{sets}</View> : null}
        {rest ? <View className="mt-2">{rest}</View> : null}
      </View>
    </Pressable>
  )
}
