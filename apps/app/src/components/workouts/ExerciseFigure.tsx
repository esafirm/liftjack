import { Pressable, StyleSheet, View } from 'react-native'
import type { Exercise } from '@liftjack/shared'
import { MuscleFigures, worked } from './MuscleFigures'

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

// The muscles an exercise works, in the place of its clip.
export function ExerciseFigure({ exercise, height, ...press }: ClipProps) {
  return (
    <View className="w-full items-center justify-end overflow-hidden" style={{ height }}>
      <MuscleFigures data={worked([exercise.muscle_group], exercise.secondary_muscles ?? [])} height={height - 24} />
      <PictureButton {...press} />
    </View>
  )
}
