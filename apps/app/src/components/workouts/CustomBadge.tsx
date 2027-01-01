import { useTranslation } from '@liftjack/shared'
import { AppText } from '../ui'

export function CustomBadge() {
  const { t } = useTranslation()
  return <AppText variant="caption" color="secondary" accessibilityLabel={t('exercises.custom.badgeLabel')}>{t('exercises.custom.badge')}</AppText>
}
