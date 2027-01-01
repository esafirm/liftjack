import { Pressable, StyleSheet, View } from 'react-native'
import type { Exercise } from '@liftjack/shared'
import { tutorialOf } from '../../lib/tutorials'
import { MuscleFigures, worked } from './MuscleFigures'
import { WatchVideo } from './WatchVideo'

export interface ClipProps {
  exercise: Pick<Exercise, 'name' | 'muscle_group'> & Partial<Pick<Exercise, 'slug' | 'secondary_muscles'>>
  height: number
  /** Makes the whole picture a button, named `pressLabel`. */
  onPress?: () => void
  pressLabel?: string
}

export function PictureButton({ onPress, pressLabel }: Pick<ClipProps, 'onPress' | 'pressLabel'>) {
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={pressLabel} style={StyleSheet.absoluteFill} /> : null
}

// The muscles an exercise works, in the place of its clip, with the video it has on YouTube.
export function ExerciseFigure({ exercise, height, ...press }: ClipProps) {
  const video = tutorialOf(exercise.slug)
  return (
    <View className="w-full items-center justify-end overflow-hidden" style={{ height }}>
      <MuscleFigures data={worked([exercise.muscle_group], exercise.secondary_muscles ?? [])} height={height - (video ? 76 : 24)} />
      <PictureButton {...press} />
      {video ? <View className="mt-2"><WatchVideo exercise={exercise} /></View> : null}
    </View>
  )
}
