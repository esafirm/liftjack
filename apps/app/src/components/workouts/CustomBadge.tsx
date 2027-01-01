import { View } from 'react-native'
import { useTranslation } from '@lyftr/shared'
import { AppText } from '../ui'


// `pill` is MuscleBadge's: the exercise page sets the badge among its pill tags.
export function CustomBadge({ className = '', pill = false }: { className?: string; pill?: boolean }) {
  const { t } = useTranslation()
  return (
    <View
      accessible
      accessibilityLabel={t('exercises.custom.badgeLabel')}
      className={`bg-surface-muted ${pill ? 'rounded-full border border-surface-border px-3 py-1' : 'self-start rounded px-1.5 py-0.5'} ${className}`}
    >
      <AppText variant="caption" color="secondary">{t('exercises.custom.badge')}</AppText>
    </View>
  )
}
