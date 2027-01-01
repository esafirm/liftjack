import { useTranslation } from '@liftjack/shared'
import { AppText } from '../../ui'

// Marks the member to do next in a round.
export function UpNextPill() {
  const { t } = useTranslation()
  return (
    <AppText variant="bodySemibold">{t('workouts.superset.upNext')}</AppText>
  )
}
