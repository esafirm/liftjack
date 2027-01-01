import { View } from 'react-native'
import { useTranslation, type Exercise, type StarterDay } from '@liftjack/shared'
import { AppText, Card } from '../ui'
import { ExerciseImage } from '../workouts/ExerciseImage'
import { useStarterWords } from './words'

// The proposed program, day by day, with what each exercise asks for.
export function PlanDays({ days, exercises }: { days: StarterDay[]; exercises: Exercise[] }) {
  const { t } = useTranslation()
  const words = useStarterWords()
  const bySlug = new Map(exercises.map((e) => [e.slug, e]))
  return (
    <View className="gap-4">
      {days.map((day, i) => (
        <Card key={i}>
          <AppText variant="heading" headingLevel={2}>{words.day(day)}</AppText>
          <View className="mt-3 gap-3">
            {day.exercises.map((e) => {
              const exercise = bySlug.get(e.slug)
              if (!exercise) return null
              return (
                <View key={e.slug} className="flex-row items-center gap-3">
                  <ExerciseImage url={exercise.image_url} muscles={exercise} />
                  <View className="min-w-0 flex-1">
                    <AppText variant="bodySemibold">{exercise.name}</AppText>
                    <AppText variant="caption" color="muted">{t('onboarding.plan.restLine', { seconds: e.rest })}</AppText>
                  </View>
                  <AppText variant="bodySemibold" color="secondary" style={{ fontVariant: ['tabular-nums'] }}>
                    {e.seconds > 0
                      ? t('onboarding.plan.target.hold', { sets: e.sets, seconds: e.seconds })
                      : t('onboarding.plan.target.reps', { sets: e.sets, reps: e.reps })}
                  </AppText>
                </View>
              )
            })}
          </View>
        </Card>
      ))}
    </View>
  )
}
