import { useMemo } from 'react'
import { useTranslation, type StarterDay, type StarterExercise } from '@liftjack/shared'

// The names and notes of a starter program, in the app's language. They are saved with the
// program, which is the person's own from then on.
export function useStarterWords() {
  const { t } = useTranslation()
  return useMemo(() => ({
    program: (days: StarterDay[]) =>
      t(days.length <= 3 ? 'onboarding.name.full' : days.length === 4 ? 'onboarding.name.upperLower' : 'onboarding.name.upperLowerFull'),
    day: (day: StarterDay) => {
      const name = t(`onboarding.day.${day.kind}`)
      return day.letter ? t('onboarding.day.lettered', { name, letter: day.letter }) : name
    },
    note: (e: StarterExercise) =>
      e.seconds > 0 ? t('onboarding.note.hold', { seconds: e.seconds }) : e.note ? t(`onboarding.note.${e.note}`) : '',
  }), [t])
}
